
from rest_framework.routers import DefaultRouter

from .views import (
    PriceReportViewSet,
    ReportReviewViewSet,
    ReportImageViewSet,
)

router = DefaultRouter()

router.register(
    'reports',
    PriceReportViewSet,
    basename='price-report'
)

router.register(
    'reviews',
    ReportReviewViewSet,
    basename='report-review'
)

router.register(
    'images',
    ReportImageViewSet,
    basename='report-image'
)

urlpatterns = router.urls
