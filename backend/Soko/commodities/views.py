from django.shortcuts import render

# Create your views here.

from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser
from django.db.models import Count

from Soko.mixins import ProtectedDeleteMixin
from .models import Category, Commodity
from .serializers import CategorySerializer, CommoditySerializer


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

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]

        return [IsAdminUser()]

