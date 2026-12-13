from django.shortcuts import render

# Create your views here.

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from django.db.models import Count, Q

from Soko.mixins import ProtectedDeleteMixin
from .models import Category, Commodity
from .serializers import (
    CategorySerializer,
    CommoditySerializer,
    PopularCommoditySerializer,
)


class CategoryViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):

    queryset = Category.objects.annotate(
        commodity_count=Count('commodities')
    ).order_by('name')
    serializer_class = CategorySerializer

    protected_delete_message = (
        'This category still has commodities and cannot be deleted.'
    )

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]

        return [IsAdminUser()]


class CommodityViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):

    queryset = Commodity.objects.select_related(
        'category'
    ).all().order_by('name')

    serializer_class = CommoditySerializer

    protected_delete_message = (
        'This commodity is referenced by price reports and cannot be deleted.'
    )

    def get_serializer_class(self):
        if self.action == 'popular':
            return PopularCommoditySerializer

        return CommoditySerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'popular']:
            return [AllowAny()]

        return [IsAdminUser()]

    @action(detail=False, methods=['get'], url_path='popular')
    def popular(self, request):
        """
        Public "popular groceries" list: active commodities ranked by their
        number of approved price reports.
        """

        try:
            limit = int(request.query_params.get('limit', 6))
        except (TypeError, ValueError):
            limit = 6

        limit = min(max(limit, 1), 20)

        queryset = (
            self.get_queryset()
            .filter(is_active=True)
            .annotate(
                approved_reports=Count(
                    'price_reports',
                    filter=Q(price_reports__status='APPROVED'),
                )
            )
            .order_by('-approved_reports', 'name')[:limit]
        )

        serializer = self.get_serializer(queryset, many=True)

        return Response(serializer.data)

