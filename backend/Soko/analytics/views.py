
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAdminUser

from accounts.models import User
from commodities.models import Category, Commodity
from markets.models import Market
from price_reports.models import PriceReport


from django.db import OperationalError
from django.db.models import Count, Avg, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone
from datetime import timedelta

from django.db.models import Min, Max



class AnalyticsOverviewView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        data = {
            # User statistics
            'total_users': User.objects.count(),

            'total_shoppers': User.objects.filter(
                user_type='SHOPPER'
            ).count(),

            'total_contributors': User.objects.filter(
                user_type='CONTRIBUTOR'
            ).count(),

            # Commodity statistics
            'total_categories': Category.objects.count(),

            'total_commodities': Commodity.objects.count(),

            # Market statistics
            'total_markets': Market.objects.count(),

            # Price report statistics
            'total_reports': PriceReport.objects.count(),

            'pending_reports': PriceReport.objects.filter(
                status='PENDING'
            ).count(),

            'approved_reports': PriceReport.objects.filter(
                status='APPROVED'
            ).count(),

            'rejected_reports': PriceReport.objects.filter(
                status='REJECTED'
            ).count(),
        }

        return Response(data)




class UserAnalyticsView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        users = User.objects.all()

        # User totals
        total_users = users.count()

        total_shoppers = users.filter(
            user_type='SHOPPER'
        ).count()

        total_contributors = users.filter(
            user_type='CONTRIBUTOR'
        ).count()

        active_users = users.filter(
            is_active=True
        ).count()

        inactive_users = users.filter(
            is_active=False
        ).count()

        # Registrations over the last 6 months
        six_months_ago = timezone.now() - timedelta(days=180)

        registration_rows = users.filter(
            date_joined__gte=six_months_ago
        ).values_list('date_joined', 'user_type')

        months = {}

        # Group in Python: MySQL deployments without timezone tables cannot
        # run CONVERT_TZ-based TruncMonth on DateTime fields.
        for joined_at, user_type in registration_rows:
            local = timezone.localtime(joined_at)
            key = (local.year, local.month)
            entry = months.setdefault(
                key,
                {
                    'month': local.strftime('%b %Y'),
                    'total': 0,
                    'shoppers': 0,
                    'contributors': 0,
                },
            )
            entry['total'] += 1

            if user_type == 'SHOPPER':
                entry['shoppers'] += 1
            elif user_type == 'CONTRIBUTOR':
                entry['contributors'] += 1

        ordered_months = [months[key] for key in sorted(months)]

        registration_data = [
            {'month': entry['month'], 'total': entry['total']}
            for entry in ordered_months
        ]

        registration_split = [
            {
                'month': entry['month'],
                'shoppers': entry['shoppers'],
                'contributors': entry['contributors'],
            }
            for entry in ordered_months
        ]

        return Response({
            'total_users': total_users,
            'total_shoppers': total_shoppers,
            'total_contributors': total_contributors,
            'active_users': active_users,
            'inactive_users': inactive_users,
            'registrations_over_time': registration_data,
            'registrations_by_role': registration_split,
        })




class ReportAnalyticsView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        reports = PriceReport.objects.all()

        # Overall report statistics
        total_reports = reports.count()

        pending_reports = reports.filter(
            status='PENDING'
        ).count()

        approved_reports = reports.filter(
            status='APPROVED'
        ).count()

        rejected_reports = reports.filter(
            status='REJECTED'
        ).count()

        # Approval and rejection rates
        approval_rate = (
            round((approved_reports / total_reports) * 100, 2)
            if total_reports else 0
        )

        rejection_rate = (
            round((rejected_reports / total_reports) * 100, 2)
            if total_reports else 0
        )

        # Reports submitted over the last 6 months
        six_months_ago = timezone.now() - timedelta(days=180)

        try:
            monthly_reports = (
                reports.filter(submitted_at__gte=six_months_ago)
                .annotate(month=TruncMonth('submitted_at'))
                .values('month', 'status')
                .annotate(total=Count('id'))
                .order_by('month')
            )

            monthly_data = [
                {
                    'month': item['month'].strftime('%b %Y'),
                    'status': item['status'],
                    'total': item['total']
                }
                for item in monthly_reports
            ]
        except (ValueError, OperationalError):
            # Fallback for MySQL installations without loaded timezone tables.
            buckets = {}

            rows = reports.filter(
                submitted_at__gte=six_months_ago
            ).values_list('submitted_at', 'status')

            for submitted_at, status in rows:
                local = timezone.localtime(submitted_at)
                key = (local.year, local.month)
                bucket = buckets.setdefault(
                    key,
                    {'month': local.strftime('%b %Y'), 'counts': {}},
                )
                bucket['counts'][status] = (
                    bucket['counts'].get(status, 0) + 1
                )

            monthly_data = []

            for key in sorted(buckets):
                bucket = buckets[key]

                for status, total in bucket['counts'].items():
                    monthly_data.append({
                        'month': bucket['month'],
                        'status': status,
                        'total': total,
                    })

        return Response({
            'total_reports': total_reports,
            'pending_reports': pending_reports,
            'approved_reports': approved_reports,
            'rejected_reports': rejected_reports,
            'approval_rate': approval_rate,
            'rejection_rate': rejection_rate,
            'monthly_reports': monthly_data,
        })



class CommodityAnalyticsView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        commodities = Commodity.objects.all()

        # Commodity statistics
        total_commodities = commodities.count()

        active_commodities = commodities.filter(
            is_active=True
        ).count()

        inactive_commodities = commodities.filter(
            is_active=False
        ).count()

        total_categories = Category.objects.count()

        # Reports grouped by commodity
        commodity_reports = (
            commodities
            .annotate(
                report_count=Count('price_reports'),
                average_price=Avg('price_reports__price'),
            )
            .values(
                'id',
                'name',
                'category__name',
                'report_count',
                'average_price',
            )
            .order_by('-report_count', 'name')
        )

        commodity_data = [
            {
                'id': item['id'],
                'name': item['name'],
                'category': item['category__name'],
                'total_reports': item['report_count'],
                'average_price': (
                    round(float(item['average_price']), 2)
                    if item['average_price'] is not None else 0
                ),
            }
            for item in commodity_reports
        ]

        # Reports grouped by category
        category_reports = (
            Category.objects
            .annotate(
                report_count=Count('commodities__price_reports')
            )
            .values('id', 'name', 'report_count')
            .order_by('-report_count', 'name')
        )

        category_data = [
            {
                'id': item['id'],
                'category': item['name'],
                'total_reports': item['report_count'],
            }
            for item in category_reports
        ]

        return Response({
            'total_commodities': total_commodities,
            'active_commodities': active_commodities,
            'inactive_commodities': inactive_commodities,
            'total_categories': total_categories,
            'commodity_reports': commodity_data,
            'category_reports': category_data,
        })



class MarketAnalyticsView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        markets = Market.objects.all()

        # Market statistics
        total_markets = markets.count()

        active_markets = markets.filter(
            is_active=True
        ).count()

        inactive_markets = markets.filter(
            is_active=False
        ).count()

        # Reports grouped by market
        market_reports = (
            markets
            .annotate(
                total_reports=Count('price_reports'),
                approved_reports=Count(
                    'price_reports',
                    filter=Q(price_reports__status='APPROVED')
                ),
                pending_reports=Count(
                    'price_reports',
                    filter=Q(price_reports__status='PENDING')
                ),
                rejected_reports=Count(
                    'price_reports',
                    filter=Q(price_reports__status='REJECTED')
                ),
                average_price=Avg('price_reports__price')
            )
            .order_by('-total_reports', 'name')
        )

        market_data = [
            {
                'id': market.id,
                'name': market.name,
                'location': market.location,
                'total_reports': market.total_reports,
                'approved_reports': market.approved_reports,
                'pending_reports': market.pending_reports,
                'rejected_reports': market.rejected_reports,
                'average_price': (
                    round(float(market.average_price), 2)
                    if market.average_price is not None else 0
                ),
            }
            for market in market_reports
        ]

        return Response({
            'total_markets': total_markets,
            'active_markets': active_markets,
            'inactive_markets': inactive_markets,
            'market_reports': market_data,
        })



class PriceTrendsView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        reports = PriceReport.objects.filter(
            status='APPROVED'
        )

        # Monthly price trends grouped by commodity
        commodity_trends = (
            reports
            .annotate(month=TruncMonth('date_observed'))
            .values(
                'month',
                'commodity__id',
                'commodity__name'
            )
            .annotate(
                average_price=Avg('price'),
                lowest_price=Min('price'),
                highest_price=Max('price'),
                total_reports=Count('id')
            )
            .order_by('month', 'commodity__name')
        )

        commodity_data = [
            {
                'month': item['month'].strftime('%b %Y'),
                'commodity_id': item['commodity__id'],
                'commodity': item['commodity__name'],
                'average_price': round(float(item['average_price']), 2),
                'lowest_price': round(float(item['lowest_price']), 2),
                'highest_price': round(float(item['highest_price']), 2),
                'total_reports': item['total_reports'],
            }
            for item in commodity_trends
        ]

        # Monthly price trends grouped by market
        market_trends = (
            reports
            .annotate(month=TruncMonth('date_observed'))
            .values(
                'month',
                'market__id',
                'market__name'
            )
            .annotate(
                average_price=Avg('price'),
                total_reports=Count('id')
            )
            .order_by('month', 'market__name')
        )

        market_data = [
            {
                'month': item['month'].strftime('%b %Y'),
                'market_id': item['market__id'],
                'market': item['market__name'],
                'average_price': round(float(item['average_price']), 2),
                'total_reports': item['total_reports'],
            }
            for item in market_trends
        ]

        # Overall monthly average across all approved reports.
        overall_monthly = (
            reports
            .annotate(month=TruncMonth('date_observed'))
            .values('month')
            .annotate(
                average_price=Avg('price'),
                total_reports=Count('id'),
            )
            .order_by('month')
        )

        overall_data = [
            {
                'month': item['month'].strftime('%b %Y'),
                'average_price': round(float(item['average_price']), 2),
                'total_reports': item['total_reports'],
            }
            for item in overall_monthly
        ]

        return Response({
            'commodity_price_trends': commodity_data,
            'market_price_trends': market_data,
            'overall_monthly': overall_data,
        })

class PublicStatsView(APIView):
    """Anonymous-safe platform counters used by the shopper home page."""

    permission_classes = [AllowAny]

    def get(self, request):

        week_ago = timezone.now() - timedelta(days=7)

        approved = PriceReport.objects.filter(status='APPROVED')

        return Response({
            'total_commodities': Commodity.objects.filter(
                is_active=True
            ).count(),
            'total_markets': Market.objects.filter(
                is_active=True
            ).count(),
            'approved_reports': approved.count(),
            'recent_reports': approved.filter(
                submitted_at__gte=week_ago
            ).count(),
        })
