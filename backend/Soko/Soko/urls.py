
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # Django administration
    path('admin/', admin.site.urls),

    # API endpoints
    path('api/accounts/', include('accounts.urls')),
    path('api/commodities/', include('commodities.urls')),
    path('api/markets/', include('markets.urls')),
    path('api/price-reports/', include('price_reports.urls')),
    path('api/analytics/', include('analytics.urls')),
]


if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
