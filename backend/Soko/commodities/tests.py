from datetime import date

from rest_framework.test import APITestCase

from accounts.models import User
from markets.models import Market
from price_reports.models import PriceReport

from .models import Category, Commodity


class ProtectedDeleteTests(APITestCase):
    """Categories and commodities referenced elsewhere return a readable 400."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='siteadmin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000020',
            user_type='CONTRIBUTOR',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000021',
            user_type='CONTRIBUTOR',
        )

        cls.category = Category.objects.create(name='Vegetables')
        cls.commodity = Commodity.objects.create(
            name='Tomatoes',
            category=cls.category,
        )
        cls.market = Market.objects.create(
            name='Kilifi Market',
            location='Kilifi Town',
        )

        cls.report = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.commodity,
            market=cls.market,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
        )

    def test_category_with_commodities_cannot_be_deleted(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(
            f'/api/commodities/categories/{self.category.id}/'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.data)
        self.assertTrue(Category.objects.filter(id=self.category.id).exists())

    def test_commodity_used_by_reports_cannot_be_deleted(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(
            f'/api/commodities/items/{self.commodity.id}/'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('error', response.data)
        self.assertTrue(Commodity.objects.filter(id=self.commodity.id).exists())

    def test_empty_category_can_be_deleted(self):

        empty = Category.objects.create(name='Empty Category')

        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(
            f'/api/commodities/categories/{empty.id}/'
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Category.objects.filter(id=empty.id).exists())

    def test_non_admin_cannot_delete_category(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.delete(
            f'/api/commodities/categories/{self.category.id}/'
        )

        self.assertEqual(response.status_code, 403)

    def test_commodity_image_can_be_cleared(self):

        self.commodity.image = 'commodities/example.jpg'
        self.commodity.save(update_fields=['image'])

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'/api/commodities/items/{self.commodity.id}/',
            {'image': None},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.commodity.refresh_from_db()
        self.assertFalse(self.commodity.image)

    def test_create_category_returns_commodity_count(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            '/api/commodities/categories/',
            {'name': 'Fruits', 'description': 'Fresh fruit.'},
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['commodity_count'], 0)


class PopularCommodityTests(APITestCase):
    """Public popular-groceries ranking by approved report count."""

    @classmethod
    def setUpTestData(cls):

        cls.contributor = User.objects.create_user(
            username='popularcontributor',
            password='test-pass-123',
            full_name='Popular Contributor',
            phone='0700000080',
            user_type='CONTRIBUTOR',
        )

        cls.category = Category.objects.create(name='Vegetables')
        cls.market = Market.objects.create(
            name='Kilifi Market',
            location='Kilifi Town',
        )

        cls.tomatoes = Commodity.objects.create(
            name='Tomatoes',
            category=cls.category,
            is_active=True,
        )
        cls.rice = Commodity.objects.create(
            name='Rice',
            category=cls.category,
            is_active=True,
        )
        cls.cabbage = Commodity.objects.create(
            name='Cabbage',
            category=cls.category,
            is_active=True,
        )
        cls.oil = Commodity.objects.create(
            name='Cooking Oil',
            category=cls.category,
            is_active=False,
        )

        cls._report(cls.tomatoes, 'APPROVED')
        cls._report(cls.tomatoes, 'APPROVED')
        cls._report(cls.tomatoes, 'PENDING')
        cls._report(cls.rice, 'APPROVED')
        cls._report(cls.oil, 'APPROVED')

    @classmethod
    def _report(cls, commodity, status):
        PriceReport.objects.create(
            user=cls.contributor,
            commodity=commodity,
            market=cls.market,
            price='90.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status=status,
        )

    def test_popular_is_public_and_orders_by_approved_reports(self):

        response = self.client.get('/api/commodities/items/popular/')

        self.assertEqual(response.status_code, 200)

        rows = response.data
        self.assertEqual(
            [row['name'] for row in rows],
            ['Tomatoes', 'Rice', 'Cabbage'],
        )
        self.assertEqual(
            [row['approved_reports'] for row in rows],
            [2, 1, 0],
        )
        self.assertNotIn('Cooking Oil', [row['name'] for row in rows])

    def test_popular_supports_limit(self):

        response = self.client.get(
            '/api/commodities/items/popular/',
            {'limit': 1},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['name'], 'Tomatoes')
