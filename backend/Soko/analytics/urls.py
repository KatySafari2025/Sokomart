
from django.urls import path

from .views import AnalyticsOverviewView, UserAnalyticsView, ReportAnalyticsView, CommodityAnalyticsView, MarketAnalyticsView, PriceTrendsView, PublicStatsView


urlpatterns = [
    path(
        'overview/',
        AnalyticsOverviewView.as_view(),
        name='analytics-overview'
    ),
    path(
        'users/',
        UserAnalyticsView.as_view(),
        name='user-analytics'
    ),
    path('reports/', ReportAnalyticsView.as_view(), name='report-analytics'),
    path(
        'commodities/',
        CommodityAnalyticsView.as_view(),
        name='commodity-analytics'
    ),

    path(
        'markets/',
        MarketAnalyticsView.as_view(),
        name='market-analytics'
    ),

    path(
        'price-trends/',
        PriceTrendsView.as_view(),
        name='price-trends'
    ),
    path(
        'public/',
        PublicStatsView.as_view(),
        name='public-stats'
    )

]