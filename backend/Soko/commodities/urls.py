
from rest_framework.routers import DefaultRouter
from .views import CategoryViewSet, CommodityViewSet

router = DefaultRouter()

router.register('categories', CategoryViewSet, basename='category')
router.register('items', CommodityViewSet, basename='commodity')

urlpatterns = router.urls
