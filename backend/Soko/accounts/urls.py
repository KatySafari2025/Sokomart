
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import (
    RegisterView,
    ProfileView,
    AdminUserViewSet,
    AdminNotificationViewSet,
    FavoriteViewSet,
    NotificationViewSet,
)

router = DefaultRouter()

router.register(
    'admin/users',
    AdminUserViewSet,
    basename='admin-user'
)

router.register(
    'admin/notifications',
    AdminNotificationViewSet,
    basename='admin-notification'
)

router.register(
    'favorites',
    FavoriteViewSet,
    basename='favorite'
)

router.register(
    'notifications',
    NotificationViewSet,
    basename='notification'
)

urlpatterns = [
    # Registration
    path('register/', RegisterView.as_view(), name='register'),

    # JWT authentication
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # User profile
    path('profile/', ProfileView.as_view(), name='profile'),

    # Favorites and notifications
    path('', include(router.urls)),
]
