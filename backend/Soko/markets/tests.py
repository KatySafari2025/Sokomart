from datetime import date

from rest_framework.test import APITestCase

from accounts.models import User
from commodities.models import Category, Commodity
from price_reports.models import PriceReport

from .models import Market


class MarketProtectedDeleteTests(APITestCase):
    """Markets referenced by price reports return a readable 400 on delete."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='siteadmin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000030',
            user_type='CONTRIBUTOR',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000031',
            user_type='CONTRIBUTOR',
        )

        category = Category.objects.create(name='Vegetables')
        commodity = Commodity.objects.create(
            name='Tomatoes',
            category=category,
        )

        cls.market = Market.objects.create(
            name='Kilifi Market',
            location='Kilifi Town',
        )

        PriceReport.objects.create(
            user=cls.contributor,
            commodity=commodity,
            market=cls.market,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
        )

    def test_market_used_by_reports_cannot_be_deleted(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(
            f'/api/markets/markets/{self.market.id}/'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.data)
        self.assertTrue(Market.objects.filter(id=self.market.id).exists())

    def test_unused_market_can_be_deleted(self):

        unused = Market.objects.create(
            name='Unused Market',
            location='Nowhere',
        )

        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(
            f'/api/markets/markets/{unused.id}/'
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Market.objects.filter(id=unused.id).exists())

    def test_non_admin_cannot_delete_market(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.delete(
            f'/api/markets/markets/{self.market.id}/'
        )

        self.assertEqual(response.status_code, 403)

    def test_market_image_can_be_cleared(self):

        self.market.image = 'markets/example.jpg'
        self.market.save(update_fields=['image'])

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'/api/markets/markets/{self.market.id}/',
            {'image': None},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.market.refresh_from_db()
        self.assertFalse(self.market.image)

    def test_create_market_returns_report_count(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            '/api/markets/markets/',
            {
                'name': 'New Market',
                'county': 'Kilifi',
                'location': 'New Location',
                'description': 'A newly added market.',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['report_count'], 0)
