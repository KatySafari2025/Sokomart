
from rest_framework import serializers
from .models import Category, Commodity


class CategorySerializer(serializers.ModelSerializer):

    commodity_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id',
            'name',
            'description',
            'commodity_count',
            'created_at',
        ]

    def get_commodity_count(self, obj):
        count = getattr(obj, 'commodity_count', None)

        if count is not None:
            return count

        return obj.commodities.count()


class CommoditySerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source='category.name',
        read_only=True
    )

    class Meta:
        model = Commodity
        fields = [
            'id',
            'category',
            'category_name',
            'name',
            'description',
            'image',
            'is_active',
            'created_at',
        ]


class PopularCommoditySerializer(CommoditySerializer):
    """Commodity rows annotated with their approved report count."""

    approved_reports = serializers.IntegerField(read_only=True)

    class Meta(CommoditySerializer.Meta):
        fields = CommoditySerializer.Meta.fields + ['approved_reports']
