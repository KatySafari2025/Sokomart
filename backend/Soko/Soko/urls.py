
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve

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
else:
    # Serve uploaded files when no object storage is configured. Attach a
    # persistent Railway volume at backend/Soko/media, or move uploads to
    # Cloudinary/S3 for long-term production use.
    urlpatterns += [
        re_path(
            r'^media/(?P<path>.*)$',
            serve,
            {'document_root': settings.MEDIA_ROOT},
        ),
    ]
