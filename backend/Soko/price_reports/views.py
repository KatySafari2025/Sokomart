
from django.db import transaction
from django.db.models import Count, Q
from rest_framework import viewsets, serializers
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    IsAdminUser,
)
from rest_framework.response import Response

from .models import PriceReport, ReportReview, ReportImage
from .serializers import (
    PriceReportSerializer,
    MyReportSerializer,
    PriceReportDetailSerializer,
    ReportReviewSerializer,
    ReportImageSerializer,
)
from accounts.models import Notification
from Soko.pagination import AdminPagination


class IsContributor(IsAuthenticated):
    """
    Allows authenticated contributors to submit reports.
    """

    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.user_type == 'CONTRIBUTOR'
        )


class MyReportsPagination(PageNumberPagination):
    """
    Pagination for the contributor's own reports.

    Passing page_size=0 returns every matching row (used for CSV export).
    """

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        if request.query_params.get(self.page_size_query_param) == '0':
            return None

        return super().paginate_queryset(queryset, request, view)


# Query-string values accepted from the My Reports page.
MY_REPORT_ORDERING = {
    'newest': '-submitted_at',
    'oldest': 'submitted_at',
    'price_high': '-price',
    'price_low': 'price',
}


class PriceReportViewSet(viewsets.ModelViewSet):

    serializer_class = PriceReportSerializer
    pagination_class = AdminPagination

    def get_serializer_class(self):

        if self.action == 'retrieve':
            return PriceReportDetailSerializer

        if self.action == 'mine':
            return MyReportSerializer

        return PriceReportSerializer

    def get_queryset(self):

        queryset = PriceReport.objects.select_related(
            'user',
            'commodity',
            'commodity__category',
            'market'
        ).all().order_by('-submitted_at')

        if self.action == 'retrieve':
            queryset = queryset.prefetch_related('images')

        user = self.request.user

        # Administrators can see every report.
        if user.is_authenticated and user.is_staff:
            return queryset

        # Contributors can see their own reports.
        if user.is_authenticated and user.user_type == 'CONTRIBUTOR':
            return queryset.filter(user=user)

        # Shoppers and anonymous visitors see approved reports only.
        return queryset.filter(
            status=PriceReport.ReportStatus.APPROVED
        )

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)

        if self.action != 'list':
            return queryset

        params = self.request.query_params
        status = params.get('status')
        category = params.get('category')
        market = params.get('market')
        commodity = params.get('commodity')
        search = params.get('search', '').strip()
        date = params.get('date')

        if status in ['PENDING', 'APPROVED', 'REJECTED']:
            queryset = queryset.filter(status=status)

        if category and category.isdigit():
            queryset = queryset.filter(commodity__category_id=category)

        if market and market.isdigit():
            queryset = queryset.filter(market_id=market)

        if commodity and commodity.isdigit():
            queryset = queryset.filter(commodity_id=commodity)

        if search:
            filters = (
                Q(commodity__name__icontains=search)
                | Q(market__name__icontains=search)
                | Q(user__full_name__icontains=search)
                | Q(user__username__icontains=search)
            )

            digits = ''.join(character for character in search if character.isdigit())

            if digits:
                filters |= Q(id=int(digits))

            queryset = queryset.filter(filters)

        if date:
            queryset = queryset.filter(submitted_at__date=date)

        return queryset

    def get_permissions(self):

        if self.action in ['list', 'retrieve']:
            return [AllowAny()]

        if self.action == 'create':
            return [IsContributor()]

        if self.action == 'mine':
            return [IsContributor()]

        if self.action in ['update', 'partial_update', 'destroy']:
            return [IsAdminUser()]

        if self.action == 'review':
            return [IsAdminUser()]

        return [IsAuthenticated()]

    def perform_create(self, serializer):

        serializer.save(user=self.request.user)

    def _filter_my_reports(self, queryset, request):
        """
        Apply the search, status, category and ordering query parameters
        used by the My Reports page.
        """

        search = request.query_params.get('search', '').strip()

        if search:
            queryset = queryset.filter(
                Q(commodity__name__icontains=search)
                | Q(market__name__icontains=search)
            )

        status = request.query_params.get('status', '').upper()

        if status in PriceReport.ReportStatus.values:
            queryset = queryset.filter(status=status)

        category = request.query_params.get('category', '').strip()

        if category and category.lower() != 'all':
            if category.isdigit():
                queryset = queryset.filter(
                    commodity__category_id=category
                )
            else:
                queryset = queryset.filter(
                    commodity__category__name__iexact=category
                )

        ordering = request.query_params.get('ordering', 'newest')

        return queryset.order_by(
            MY_REPORT_ORDERING.get(ordering, '-submitted_at')
        )

    @action(detail=False, methods=['get'], url_path='mine')
    def mine(self, request):
        """
        Reports belonging to the signed-in contributor, with optional
        search/filter/ordering, pagination and status totals.

        GET /api/price-reports/reports/mine/
        """

        queryset = PriceReport.objects.filter(
            user=request.user
        ).select_related(
            'user',
            'commodity',
            'commodity__category',
            'market'
        ).prefetch_related(
            'reviews',
            'reviews__admin',
        )

        # Counts cover every report the contributor has, not just the
        # filtered page, so the summary cards stay stable.
        summary = queryset.aggregate(
            total=Count('id'),
            pending=Count(
                'id',
                filter=Q(status=PriceReport.ReportStatus.PENDING)
            ),
            approved=Count(
                'id',
                filter=Q(status=PriceReport.ReportStatus.APPROVED)
            ),
            rejected=Count(
                'id',
                filter=Q(status=PriceReport.ReportStatus.REJECTED)
            ),
        )

        queryset = self._filter_my_reports(queryset, request)

        paginator = MyReportsPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        if page is not None:
            serializer = self.get_serializer(page, many=True)

            return Response({
                'summary': summary,
                'count': paginator.page.paginator.count,
                'next': paginator.get_next_link(),
                'previous': paginator.get_previous_link(),
                'results': serializer.data,
            })

        serializer = self.get_serializer(queryset, many=True)

        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def review(self, request, pk=None):

        report = self.get_object()

        if report.status != PriceReport.ReportStatus.PENDING:
            return Response(
                {'error': 'This report has already been reviewed.'},
                status=400
            )

        decision = request.data.get('decision')
        comments = request.data.get('comments', '')

        if decision not in [
            ReportReview.ReviewDecision.APPROVED,
            ReportReview.ReviewDecision.REJECTED
        ]:
            raise serializers.ValidationError({
                'decision': 'Choose APPROVED or REJECTED.'
            })

        with transaction.atomic():

            report.status = decision
            report.save(update_fields=['status', 'updated_at'])

            ReportReview.objects.create(
                report=report,
                admin=request.user,
                decision=decision,
                comments=comments
            )

            if decision == ReportReview.ReviewDecision.APPROVED:

                Notification.objects.create(
                    user=report.user,
                    title='Price report approved',
                    message=(
                        f'Your price report for {report.commodity.name} '
                        f'at {report.market.name} has been approved.'
                    ),
                    notification_type=Notification.NotificationType.APPROVAL
                )

            else:

                Notification.objects.create(
                    user=report.user,
                    title='Price report rejected',
                    message=(
                        f'Your price report for {report.commodity.name} '
                        f'at {report.market.name} has been rejected.'
                    ),
                    notification_type=Notification.NotificationType.REJECTION
                )

        return Response({
            'message': f'Report {decision.lower()} successfully.',
            'report_id': report.id,
            'status': report.status
        })


class ReportReviewViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = ReportReviewSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = AdminPagination

    def get_queryset(self):

        user = self.request.user

        queryset = ReportReview.objects.select_related(
            'report',
            'admin',
            'report__user',
            'report__commodity__category',
            'report__market',
        ).order_by('-reviewed_at')

        if user.is_staff:
            pass
        elif user.user_type == 'CONTRIBUTOR':
            queryset = queryset.filter(report__user=user)
        else:
            queryset = queryset.none()

        params = self.request.query_params
        report_id = params.get('report')
        search = params.get('search', '').strip()
        decision = params.get('decision')
        reviewer = params.get('reviewer')
        date_from = params.get('date_from')
        date_to = params.get('date_to')

        if report_id and report_id.isdigit():
            queryset = queryset.filter(report_id=report_id)

        if search:
            filters = (
                Q(report__commodity__name__icontains=search)
                | Q(report__user__full_name__icontains=search)
                | Q(admin__full_name__icontains=search)
                | Q(report__market__name__icontains=search)
            )

            digits = ''.join(character for character in search if character.isdigit())

            if digits:
                filters |= Q(report_id=int(digits))

            queryset = queryset.filter(filters)

        if decision in ['APPROVED', 'REJECTED']:
            queryset = queryset.filter(decision=decision)

        if reviewer:
            queryset = queryset.filter(admin__full_name=reviewer)

        if date_from:
            queryset = queryset.filter(reviewed_at__date__gte=date_from)

        if date_to:
            queryset = queryset.filter(reviewed_at__date__lte=date_to)

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        rows = page if page is not None else queryset
        serializer = self.get_serializer(rows, many=True)

        summary = queryset.aggregate(
            total=Count('id'),
            approved=Count(
                'id',
                filter=Q(decision=ReportReview.ReviewDecision.APPROVED),
            ),
            rejected=Count(
                'id',
                filter=Q(decision=ReportReview.ReviewDecision.REJECTED),
            ),
        )

        reviewers = list(
            queryset.values_list('admin__full_name', flat=True)
            .distinct()
            .order_by('admin__full_name')
        )

        if page is not None:
            response = self.get_paginated_response(serializer.data)
            response.data['summary'] = summary
            response.data['reviewers'] = reviewers
            return response

        return Response({
            'count': queryset.count(),
            'results': serializer.data,
            'summary': summary,
            'reviewers': reviewers,
        })


class ReportImageViewSet(viewsets.ModelViewSet):

    serializer_class = ReportImageSerializer
    pagination_class = AdminPagination

    def get_queryset(self):

        queryset = ReportImage.objects.select_related(
            'report',
            'report__user',
            'report__commodity__category',
            'report__market',
        ).all().order_by('-uploaded_at')

        user = self.request.user

        if user.is_authenticated and user.is_staff:
            pass
        elif user.is_authenticated and user.user_type == 'CONTRIBUTOR':
            queryset = queryset.filter(report__user=user)
        else:
            queryset = queryset.filter(
                report__status=PriceReport.ReportStatus.APPROVED
            )

        search = self.request.query_params.get('search', '').strip()
        status = self.request.query_params.get('status')
        category = self.request.query_params.get('category')
        market = self.request.query_params.get('market')

        if search:
            filters = (
                Q(report__commodity__name__icontains=search)
                | Q(report__user__full_name__icontains=search)
                | Q(report__market__name__icontains=search)
            )

            digits = ''.join(character for character in search if character.isdigit())

            if digits:
                filters |= Q(report_id=int(digits))

            queryset = queryset.filter(filters)

        if status in ['PENDING', 'APPROVED', 'REJECTED']:
            queryset = queryset.filter(report__status=status)

        if category and category.isdigit():
            queryset = queryset.filter(report__commodity__category_id=category)

        if market and market.isdigit():
            queryset = queryset.filter(report__market_id=market)

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        rows = page if page is not None else queryset
        serializer = self.get_serializer(rows, many=True)

        summary = queryset.aggregate(
            total=Count('id'),
            pending=Count(
                'id',
                filter=Q(report__status=PriceReport.ReportStatus.PENDING),
            ),
        )
        summary['reports_with_images'] = (
            queryset.values('report').distinct().count()
        )

        if page is not None:
            response = self.get_paginated_response(serializer.data)
            response.data['summary'] = summary
            return response

        return Response({
            'count': queryset.count(),
            'results': serializer.data,
            'summary': summary,
        })

    def get_permissions(self):

        if self.action == 'create':
            return [IsContributor()]

        # Only administrators may modify or remove evidence images.
        if self.action in ['update', 'partial_update', 'destroy']:
            return [IsAdminUser()]

        return [AllowAny()]

    def perform_create(self, serializer):

        report = serializer.validated_data['report']

        if report.user != self.request.user:
            raise serializers.ValidationError(
                'You can only upload images to your own reports.'
            )

        if report.status != PriceReport.ReportStatus.PENDING:
            raise serializers.ValidationError(
                'Images can only be added to pending reports.'
            )

        serializer.save()

