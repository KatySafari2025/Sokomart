
from rest_framework import serializers
from .models import Market


class MarketSerializer(serializers.ModelSerializer):

    report_count = serializers.SerializerMethodField()

    class Meta:
        model = Market
        fields = [
            'id',
            'name',
            'county',
            'location',
            'description',
            'image',
            'is_active',
            'report_count',
            'created_at',
        ]
        read_only_fields = ['id', 'report_count', 'created_at']

    def get_report_count(self, obj):
        count = getattr(obj, 'report_count', None)

        if count is not None:
            return count

        return obj.price_reports.count()
