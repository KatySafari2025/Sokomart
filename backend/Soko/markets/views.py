
from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser
from django.db.models import Count

from Soko.mixins import ProtectedDeleteMixin
from .models import Market
from .serializers import MarketSerializer


class MarketViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):

    serializer_class = MarketSerializer

    protected_delete_message = (
        'This market is referenced by price reports and cannot be deleted.'
    )

    def get_queryset(self):
        queryset = Market.objects.annotate(
            report_count=Count('price_reports')
        ).order_by('name')

        # Public users can only see active markets.
        # Staff users can see all markets.
        if not (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            queryset = queryset.filter(is_active=True)

        return queryset

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]

        return [IsAdminUser()]

