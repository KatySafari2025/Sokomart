
from rest_framework import viewsets, generics, mixins, serializers
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from django.db import transaction
from django.db.models import Count, Q

from .models import User, Favorite, Notification
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    AdminUserSerializer,
    FavoriteSerializer,
    NotificationSerializer,
    AdminNotificationSerializer,
    AdminNotificationCreateSerializer,
)
from Soko.pagination import AdminPagination


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Staff-only user directory with contribution totals."""

    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminUser]
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = User.objects.annotate(
            report_count=Count('price_reports'),
            approved_count=Count(
                'price_reports',
                filter=Q(price_reports__status='APPROVED'),
            ),
            pending_count=Count(
                'price_reports',
                filter=Q(price_reports__status='PENDING'),
            ),
            rejected_count=Count(
                'price_reports',
                filter=Q(price_reports__status='REJECTED'),
            ),
        ).order_by('-date_joined')

        search = self.request.query_params.get('search', '').strip()
        user_type = self.request.query_params.get('user_type')
        status = self.request.query_params.get('status')

        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search)
                | Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(phone__icontains=search)
            )

        if user_type in ['SHOPPER', 'CONTRIBUTOR']:
            queryset = queryset.filter(user_type=user_type)

        if status == 'active':
            queryset = queryset.filter(is_active=True)
        elif status == 'inactive':
            queryset = queryset.filter(is_active=False)

        return queryset

    def perform_update(self, serializer):
        user = serializer.instance
        data = serializer.validated_data

        if data.get('is_active') is False:
            if user == self.request.user:
                raise serializers.ValidationError({
                    'is_active': 'You cannot deactivate your own account.'
                })

            remaining_admins = User.objects.filter(
                is_staff=True,
                is_active=True,
            ).exclude(pk=user.pk)

            if user.is_staff and not remaining_admins.exists():
                raise serializers.ValidationError({
                    'is_active': 'At least one active administrator is required.'
                })

        serializer.save()


class FavoriteViewSet(viewsets.ModelViewSet):
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Favorite.objects.filter(
            user=self.request.user
        ).select_related('commodity')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    @action(detail=True, methods=['patch'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=['is_read'])

        return Response({
            'message': 'Notification marked as read.'
        })

    @action(detail=False, methods=['patch'], url_path='mark-all-read')
    def mark_all_read(self, request):
        self.get_queryset().filter(is_read=False).update(
            is_read=True
        )

        return Response({
            'message': 'All notifications marked as read.'
        })



class AdminNotificationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Staff-only notification centre: list, send, update and delete."""

    serializer_class = AdminNotificationSerializer
    permission_classes = [IsAdminUser]
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = Notification.objects.select_related('user').order_by(
            '-created_at'
        )

        search = self.request.query_params.get('search', '').strip()
        notification_type = self.request.query_params.get('notification_type')
        is_read = self.request.query_params.get('is_read')
        date = self.request.query_params.get('date')

        if search:
            filters = (
                Q(title__icontains=search)
                | Q(message__icontains=search)
                | Q(user__full_name__icontains=search)
                | Q(user__username__icontains=search)
            )

            digits = ''.join(character for character in search if character.isdigit())

            if digits:
                filters |= Q(id=int(digits))

            queryset = queryset.filter(filters)

        if notification_type:
            types = [
                value.strip()
                for value in notification_type.split(',')
                if value.strip()
            ]

            if types:
                queryset = queryset.filter(notification_type__in=types)

        if is_read in ['true', 'false']:
            queryset = queryset.filter(is_read=(is_read == 'true'))

        if date:
            queryset = queryset.filter(created_at__date=date)

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        rows = page if page is not None else queryset
        serializer = self.get_serializer(rows, many=True)

        summary = queryset.aggregate(
            total=Count('id'),
            unread=Count('id', filter=Q(is_read=False)),
        )
        summary['read'] = summary['total'] - summary['unread']
        summary['type_count'] = (
            queryset.values('notification_type').distinct().count()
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

    def create(self, request, *args, **kwargs):
        payload = AdminNotificationCreateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        data = payload.validated_data

        audience = data['audience']
        recipients = User.objects.filter(is_active=True)

        if audience == AdminNotificationCreateSerializer.Audience.SHOPPER:
            recipients = recipients.filter(
                user_type=User.UserType.SHOPPER
            )
        elif audience == AdminNotificationCreateSerializer.Audience.CONTRIBUTOR:
            recipients = recipients.filter(
                user_type=User.UserType.CONTRIBUTOR
            )
        elif audience == AdminNotificationCreateSerializer.Audience.USER:
            recipients = User.objects.filter(pk=data['user_id'])

        recipient_list = list(recipients)

        if not recipient_list:
            return Response(
                {'audience': 'No recipients match this audience.'},
                status=400
            )

        notifications = [
            Notification(
                user=recipient,
                title=data['title'],
                message=data['message'],
                notification_type=data['notification_type'],
            )
            for recipient in recipient_list
        ]

        with transaction.atomic():
            created = Notification.objects.bulk_create(notifications)

        return Response({'created': len(created)}, status=201)

    @action(detail=False, methods=['post'], url_path='bulk-read')
    def bulk_read(self, request):
        ids = request.data.get('ids')
        queryset = self.get_queryset()

        if ids:
            if not isinstance(ids, list):
                raise serializers.ValidationError({
                    'ids': 'Expected a list of notification ids.'
                })

            queryset = queryset.filter(id__in=ids)

        updated = queryset.update(is_read=True)

        return Response({'updated': updated})

    @action(detail=False, methods=['post'], url_path='bulk-delete')
    def bulk_delete(self, request):
        ids = request.data.get('ids')

        if not isinstance(ids, list) or not ids:
            raise serializers.ValidationError({
                'ids': 'Provide a list of notification ids to delete.'
            })

        deleted, _ = self.get_queryset().filter(id__in=ids).delete()

        return Response({'deleted': deleted})
