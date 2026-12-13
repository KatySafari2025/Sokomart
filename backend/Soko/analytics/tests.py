from datetime import date

from rest_framework.test import APITestCase

from accounts.models import User
from commodities.models import Category, Commodity
from markets.models import Market
from price_reports.models import PriceReport


class AnalyticsAdditionsTests(APITestCase):
    """Fields consumed by the administrator analytics page."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='siteadmin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000050',
            user_type='CONTRIBUTOR',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000051',
            user_type='CONTRIBUTOR',
        )

        cls.shopper = User.objects.create_user(
            username='shopper',
            password='test-pass-123',
            full_name='Shopper One',
            phone='0700000052',
            user_type='SHOPPER',
        )

        category = Category.objects.create(name='Vegetables')
        cls.commodity = Commodity.objects.create(
            name='Tomatoes',
            category=category,
        )
        cls.market = Market.objects.create(
            name='Kilifi Market',
            location='Kilifi Town',
        )

        PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.commodity,
            market=cls.market,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status='APPROVED',
        )

    def test_user_analytics_includes_role_split(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/analytics/users/')

        self.assertEqual(response.status_code, 200)
        self.assertIn('registrations_by_role', response.data)

        row = response.data['registrations_by_role'][0]
        self.assertIn('month', row)
        self.assertIn('shoppers', row)
        self.assertIn('contributors', row)

    def test_price_trends_include_overall_monthly_series(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/analytics/price-trends/')

        self.assertEqual(response.status_code, 200)
        self.assertIn('overall_monthly', response.data)

        row = response.data['overall_monthly'][0]
        self.assertEqual(row['average_price'], 80.0)
        self.assertEqual(row['total_reports'], 1)

    def test_commodity_analytics_include_average_price(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/analytics/commodities/')

        self.assertEqual(response.status_code, 200)

        row = next(
            item
            for item in response.data['commodity_reports']
            if item['id'] == self.commodity.id
        )
        self.assertEqual(row['average_price'], 80.0)

    def test_public_stats_are_available_without_authentication(self):

        response = self.client.get('/api/analytics/public/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['total_commodities'], 1)
        self.assertEqual(response.data['total_markets'], 1)
        self.assertEqual(response.data['approved_reports'], 1)
        self.assertEqual(response.data['recent_reports'], 1)

    def test_non_staff_cannot_read_analytics(self):

        self.client.force_authenticate(user=self.contributor)

        self.assertEqual(
            self.client.get('/api/analytics/overview/').status_code,
            403,
        )
