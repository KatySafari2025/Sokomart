
from rest_framework import serializers
from .models import PriceReport, ReportReview, ReportImage


class PriceReportSerializer(serializers.ModelSerializer):

    user_name = serializers.CharField(
        source='user.full_name',
        read_only=True
    )

    user_email = serializers.CharField(
        source='user.email',
        read_only=True
    )

    commodity_name = serializers.CharField(
        source='commodity.name',
        read_only=True
    )

    category_name = serializers.CharField(
    source='commodity.category.name',
    read_only=True
    )

    category_id = serializers.IntegerField(
        source='commodity.category_id',
        read_only=True
    )

    market_name = serializers.CharField(
        source='market.name',
        read_only=True
    )

    class Meta:
        model = PriceReport

        fields = [
            'id',
            'user',
            'user_name',
            'user_email',
            'commodity',
            'commodity_name',
            'category_name',
            'category_id',
            'market',
            'market_name',
            'price',
            'quantity',
            'unit',
            'date_observed',
            'notes',
            'status',
            'submitted_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'user',
            'user_name',
            'status',
            'submitted_at',
            'updated_at',
        ]


class ReportReviewSerializer(serializers.ModelSerializer):

    admin_name = serializers.CharField(
        source='admin.full_name',
        read_only=True
    )

    report_commodity = serializers.CharField(
        source='report.commodity.name',
        read_only=True
    )

    report_category = serializers.CharField(
        source='report.commodity.category.name',
        read_only=True
    )

    report_contributor = serializers.CharField(
        source='report.user.full_name',
        read_only=True
    )

    report_market = serializers.CharField(
        source='report.market.name',
        read_only=True
    )

    report_price = serializers.DecimalField(
        source='report.price',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    report_unit = serializers.CharField(
        source='report.unit',
        read_only=True
    )

    report_submitted_at = serializers.DateTimeField(
        source='report.submitted_at',
        read_only=True
    )

    class Meta:
        model = ReportReview

        fields = [
            'id',
            'report',
            'report_commodity',
            'report_category',
            'report_contributor',
            'report_market',
            'report_price',
            'report_unit',
            'report_submitted_at',
            'admin',
            'admin_name',
            'decision',
            'comments',
            'reviewed_at',
        ]

        read_only_fields = [
            'id',
            'report',
            'report_commodity',
            'report_category',
            'report_contributor',
            'report_market',
            'report_price',
            'report_unit',
            'report_submitted_at',
            'admin',
            'admin_name',
            'decision',
            'comments',
            'reviewed_at',
        ]


class ReportImageSerializer(serializers.ModelSerializer):

    report_commodity = serializers.CharField(
        source='report.commodity.name',
        read_only=True
    )

    report_category = serializers.CharField(
        source='report.commodity.category.name',
        read_only=True
    )

    report_contributor = serializers.CharField(
        source='report.user.full_name',
        read_only=True
    )

    report_market = serializers.CharField(
        source='report.market.name',
        read_only=True
    )

    report_status = serializers.CharField(
        source='report.status',
        read_only=True
    )

    report_date_observed = serializers.DateField(
        source='report.date_observed',
        read_only=True
    )

    report_submitted_at = serializers.DateTimeField(
        source='report.submitted_at',
        read_only=True
    )

    report_notes = serializers.CharField(
        source='report.notes',
        read_only=True
    )

    class Meta:
        model = ReportImage

        fields = [
            'id',
            'report',
            'report_commodity',
            'report_category',
            'report_contributor',
            'report_market',
            'report_status',
            'report_date_observed',
            'report_submitted_at',
            'report_notes',
            'image',
            'uploaded_at',
        ]

        read_only_fields = [
            'id',
            'report_commodity',
            'report_category',
            'report_contributor',
            'report_market',
            'report_status',
            'report_date_observed',
            'report_submitted_at',
            'report_notes',
            'uploaded_at',
        ]


def _latest_review_payload(obj):
    """Shared shape used by mine lists and report detail."""

    review = obj.reviews.select_related(
        'admin'
    ).order_by('-reviewed_at').first()

    if review is None:
        return None

    return {
        'decision': review.decision,
        'comments': review.comments,
        'reviewer_name': (
            review.admin.full_name or review.admin.username
        ),
        'reviewed_at': review.reviewed_at,
    }


class MyReportSerializer(PriceReportSerializer):
    """
    Contributor "My Reports" / dashboard list rows, including the
    latest review so rejected items can surface reviewer comments.
    """

    latest_review = serializers.SerializerMethodField()

    class Meta(PriceReportSerializer.Meta):

        fields = PriceReportSerializer.Meta.fields + [
            'latest_review',
        ]

    def get_latest_review(self, obj):
        return _latest_review_payload(obj)


class PriceReportDetailSerializer(PriceReportSerializer):
    """
    A single report plus its latest review and attached images.
    Used by the contributor "Report details" page.
    """

    latest_review = serializers.SerializerMethodField()
    images = ReportImageSerializer(many=True, read_only=True)

    class Meta(PriceReportSerializer.Meta):

        fields = PriceReportSerializer.Meta.fields + [
            'latest_review',
            'images',
        ]

    def get_latest_review(self, obj):
        return _latest_review_payload(obj)
