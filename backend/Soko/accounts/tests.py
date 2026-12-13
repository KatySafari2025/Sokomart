from datetime import date

from rest_framework.test import APITestCase

from commodities.models import Category, Commodity
from markets.models import Market
from price_reports.models import PriceReport

from .models import User, Notification

ADMIN_USERS_URL = '/api/accounts/admin/users/'
ADMIN_NOTIFICATIONS_URL = '/api/accounts/admin/notifications/'


class AdminUserAPITests(APITestCase):
    """The staff user directory and its contribution totals."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='siteadmin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000040',
            user_type='CONTRIBUTOR',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000041',
            user_type='CONTRIBUTOR',
        )

        cls.shopper = User.objects.create_user(
            username='shopper',
            password='test-pass-123',
            full_name='Shopper One',
            phone='0700000042',
            user_type='SHOPPER',
        )

        category = Category.objects.create(name='Vegetables')
        commodity = Commodity.objects.create(
            name='Tomatoes',
            category=category,
        )
        market = Market.objects.create(
            name='Kilifi Market',
            location='Kilifi Town',
        )

        PriceReport.objects.create(
            user=cls.contributor,
            commodity=commodity,
            market=market,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status='PENDING',
        )
        PriceReport.objects.create(
            user=cls.contributor,
            commodity=commodity,
            market=market,
            price='95.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status='APPROVED',
        )

    def test_staff_can_list_users_with_contribution_counts(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(ADMIN_USERS_URL)

        self.assertEqual(response.status_code, 200)

        payload = response.data
        rows = payload['results'] if isinstance(payload, dict) else payload
        contributor = {row['username']: row for row in rows}['contributor']

        self.assertEqual(contributor['report_count'], 2)
        self.assertEqual(contributor['approved_count'], 1)
        self.assertEqual(contributor['pending_count'], 1)
        self.assertEqual(contributor['rejected_count'], 0)
        self.assertEqual(contributor['user_type'], 'CONTRIBUTOR')

    def test_non_staff_cannot_list_users(self):

        self.client.force_authenticate(user=self.contributor)
        self.assertEqual(
            self.client.get(ADMIN_USERS_URL).status_code,
            403,
        )

        self.client.force_authenticate(user=self.shopper)
        self.assertEqual(
            self.client.get(ADMIN_USERS_URL).status_code,
            403,
        )

    def test_staff_can_update_profile_fields(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'{ADMIN_USERS_URL}{self.contributor.id}/',
            {'full_name': 'Updated Name', 'phone': '0700000099'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.contributor.refresh_from_db()
        self.assertEqual(self.contributor.full_name, 'Updated Name')
        self.assertEqual(self.contributor.phone, '0700000099')

    def test_staff_can_change_role(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'{ADMIN_USERS_URL}{self.shopper.id}/',
            {'user_type': 'CONTRIBUTOR'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.shopper.refresh_from_db()
        self.assertEqual(self.shopper.user_type, 'CONTRIBUTOR')

    def test_staff_can_suspend_and_activate_users(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f'{ADMIN_USERS_URL}{self.contributor.id}/',
            {'is_active': False},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.contributor.refresh_from_db()
        self.assertFalse(self.contributor.is_active)

        response = self.client.patch(
            f'{ADMIN_USERS_URL}{self.contributor.id}/',
            {'is_active': True},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.contributor.refresh_from_db()
        self.assertTrue(self.contributor.is_active)

    def test_staff_cannot_deactivate_their_own_account(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'{ADMIN_USERS_URL}{self.admin.id}/',
            {'is_active': False},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_user_list_supports_pagination_and_search(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            ADMIN_USERS_URL,
            {'page_size': 1, 'search': 'contributor'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(
            response.data['results'][0]['username'],
            'contributor',
        )

    def test_invalid_role_is_rejected(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'{ADMIN_USERS_URL}{self.contributor.id}/',
            {'user_type': 'ADMIN'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)


class AdminNotificationAPITests(APITestCase):
    """Staff notification centre: listing, sending, read state and deletion."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='siteadmin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000060',
            user_type='SHOPPER',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000061',
            user_type='CONTRIBUTOR',
        )

        cls.shopper = User.objects.create_user(
            username='shopper',
            password='test-pass-123',
            full_name='Shopper One',
            phone='0700000062',
            user_type='SHOPPER',
        )

    def test_staff_can_list_notifications_with_recipient_context(self):

        Notification.objects.create(
            user=self.contributor,
            title='Welcome',
            message='Thanks for joining.',
            notification_type='SYSTEM',
        )

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(ADMIN_NOTIFICATIONS_URL)

        self.assertEqual(response.status_code, 200)
        payload = response.data
        rows = payload['results'] if isinstance(payload, dict) else payload
        row = rows[0]

        self.assertEqual(row['user_name'], 'Contributor One')
        self.assertEqual(row['username'], 'contributor')
        self.assertEqual(row['user_type'], 'CONTRIBUTOR')
        self.assertEqual(row['notification_type_label'], 'System')
        self.assertIn('summary', payload)
        self.assertEqual(payload['summary']['total'], 1)
        self.assertEqual(payload['summary']['unread'], 1)

    def test_non_staff_cannot_use_notification_centre(self):

        self.client.force_authenticate(user=self.contributor)

        self.assertEqual(
            self.client.get(ADMIN_NOTIFICATIONS_URL).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                ADMIN_NOTIFICATIONS_URL,
                {
                    'title': 'Test',
                    'message': 'Test message',
                    'notification_type': 'SYSTEM',
                    'audience': 'ALL',
                },
                format='json',
            ).status_code,
            403,
        )

    def test_create_for_all_users(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            ADMIN_NOTIFICATIONS_URL,
            {
                'title': 'Platform update',
                'message': 'New prices are available.',
                'notification_type': 'PRICE_UPDATE',
                'audience': 'ALL',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['created'], 3)
        self.assertEqual(Notification.objects.count(), 3)
        self.assertTrue(
            Notification.objects.filter(
                notification_type='PRICE_UPDATE'
            ).exists()
        )

    def test_create_for_contributors_only(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            ADMIN_NOTIFICATIONS_URL,
            {
                'title': 'Contributor notice',
                'message': 'Keep your submissions accurate.',
                'notification_type': 'SYSTEM',
                'audience': 'CONTRIBUTOR',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['created'], 1)
        self.assertEqual(
            Notification.objects.get().user,
            self.contributor,
        )

    def test_create_for_individual_user(self):

        self.client.force_authenticate(user=self.admin)

        missing = self.client.post(
            ADMIN_NOTIFICATIONS_URL,
            {
                'title': 'Hello',
                'message': 'A direct message.',
                'notification_type': 'ACCOUNT',
                'audience': 'USER',
            },
            format='json',
        )
        self.assertEqual(missing.status_code, 400)

        response = self.client.post(
            ADMIN_NOTIFICATIONS_URL,
            {
                'title': 'Hello',
                'message': 'A direct message.',
                'notification_type': 'ACCOUNT',
                'audience': 'USER',
                'user_id': self.shopper.id,
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Notification.objects.get().user,
            self.shopper,
        )

    def test_broadcast_skips_inactive_users(self):

        inactive = User.objects.create_user(
            username='inactive',
            password='test-pass-123',
            full_name='Inactive User',
            phone='0700000063',
            user_type='SHOPPER',
            is_active=False,
        )

        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            ADMIN_NOTIFICATIONS_URL,
            {
                'title': 'Announcement',
                'message': 'A platform-wide notice.',
                'notification_type': 'SYSTEM',
                'audience': 'ALL',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['created'], 3)
        self.assertFalse(
            Notification.objects.filter(user=inactive).exists()
        )

        direct = self.client.post(
            ADMIN_NOTIFICATIONS_URL,
            {
                'title': 'Account notice',
                'message': 'Your account was reviewed.',
                'notification_type': 'ACCOUNT',
                'audience': 'USER',
                'user_id': inactive.id,
            },
            format='json',
        )

        self.assertEqual(direct.status_code, 201)
        self.assertTrue(
            Notification.objects.filter(user=inactive).exists()
        )

    def test_staff_can_toggle_read_state(self):

        notification = Notification.objects.create(
            user=self.shopper,
            title='Read me',
            message='Mark this as read.',
        )

        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            f'{ADMIN_NOTIFICATIONS_URL}{notification.id}/',
            {'is_read': True},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        notification.refresh_from_db()
        self.assertTrue(notification.is_read)

    def test_bulk_read_and_bulk_delete(self):

        first = Notification.objects.create(
            user=self.shopper,
            title='One',
            message='First',
        )
        second = Notification.objects.create(
            user=self.contributor,
            title='Two',
            message='Second',
        )

        self.client.force_authenticate(user=self.admin)

        read = self.client.post(
            f'{ADMIN_NOTIFICATIONS_URL}bulk-read/',
            {'ids': [first.id]},
            format='json',
        )
        self.assertEqual(read.status_code, 200)
        self.assertTrue(
            Notification.objects.get(id=first.id).is_read
        )

        deleted = self.client.post(
            f'{ADMIN_NOTIFICATIONS_URL}bulk-delete/',
            {'ids': [first.id, second.id]},
            format='json',
        )
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(deleted.data['deleted'], 2)
        self.assertEqual(Notification.objects.count(), 0)
