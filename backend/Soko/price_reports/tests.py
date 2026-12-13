import tempfile
from datetime import date, datetime
from datetime import timezone as dt_timezone
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APITestCase

from accounts.models import User
from commodities.models import Category, Commodity
from markets.models import Market
from price_reports.models import PriceReport, ReportReview, ReportImage

MY_REPORTS_URL = '/api/price-reports/reports/mine/'


class MyReportsAPITests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000001',
            user_type='CONTRIBUTOR',
        )

        cls.other_contributor = User.objects.create_user(
            username='contributor2',
            password='test-pass-123',
            full_name='Contributor Two',
            phone='0700000002',
            user_type='CONTRIBUTOR',
        )

        cls.shopper = User.objects.create_user(
            username='shopper',
            password='test-pass-123',
            full_name='Shopper One',
            phone='0700000003',
            user_type='SHOPPER',
        )

        cls.admin = User.objects.create_user(
            username='admin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000004',
            user_type='SHOPPER',
            is_staff=True,
        )

        cls.vegetables = Category.objects.create(name='Vegetables')
        cls.grains = Category.objects.create(name='Grains')

        cls.tomatoes = Commodity.objects.create(
            category=cls.vegetables,
            name='Tomatoes',
        )
        cls.rice = Commodity.objects.create(
            category=cls.grains,
            name='Rice',
        )

        cls.kilifi = Market.objects.create(
            name='Kilifi Market',
            location='Kilifi Town',
        )
        cls.mnarani = Market.objects.create(
            name='Mnarani Market',
            location='Mnarani',
        )

        cls.approved = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.tomatoes,
            market=cls.kilifi,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date(2026, 12, 1),
            status=PriceReport.ReportStatus.APPROVED,
        )
        cls.pending = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.rice,
            market=cls.mnarani,
            price='180.00',
            quantity='1.000',
            unit='KG',
            date_observed=date(2026, 12, 2),
            status=PriceReport.ReportStatus.PENDING,
        )
        cls.rejected = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.tomatoes,
            market=cls.mnarani,
            price='90.00',
            quantity='1.000',
            unit='KG',
            date_observed=date(2026, 11, 30),
            status=PriceReport.ReportStatus.REJECTED,
        )
        cls.other_report = PriceReport.objects.create(
            user=cls.other_contributor,
            commodity=cls.tomatoes,
            market=cls.kilifi,
            price='70.00',
            quantity='1.000',
            unit='KG',
            date_observed=date(2026, 12, 3),
        )

        # Pin submission timestamps so ordering assertions are stable.
        for report, submitted_at in [
            (cls.approved, datetime(2026, 12, 1, 9, 0, tzinfo=dt_timezone.utc)),
            (cls.pending, datetime(2026, 12, 2, 9, 0, tzinfo=dt_timezone.utc)),
            (cls.rejected, datetime(2026, 11, 30, 9, 0, tzinfo=dt_timezone.utc)),
        ]:
            PriceReport.objects.filter(pk=report.pk).update(
                submitted_at=submitted_at
            )

    def test_requires_a_contributor_account(self):

        self.client.force_authenticate(user=None)
        response = self.client.get(MY_REPORTS_URL)
        self.assertEqual(response.status_code, 401)

        self.client.force_authenticate(user=self.shopper)
        response = self.client.get(MY_REPORTS_URL)
        self.assertEqual(response.status_code, 403)

    def test_returns_only_the_signed_in_contributors_reports(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(MY_REPORTS_URL)

        self.assertEqual(response.status_code, 200)
        ids = {row['id'] for row in response.data['results']}

        self.assertEqual(
            ids,
            {self.approved.id, self.pending.id, self.rejected.id}
        )
        self.assertNotIn(self.other_report.id, ids)

    def test_summary_counts_cover_all_reports(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(MY_REPORTS_URL)

        self.assertEqual(
            response.data['summary'],
            {
                'total': 3,
                'pending': 1,
                'approved': 1,
                'rejected': 1,
            }
        )

    def test_summary_is_not_affected_by_filters(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(MY_REPORTS_URL, {'status': 'APPROVED'})

        self.assertEqual(response.data['count'], 1)
        self.assertEqual(response.data['summary']['total'], 3)
        self.assertEqual(response.data['summary']['approved'], 1)

    def test_status_filter(self):

        self.client.force_authenticate(user=self.contributor)

        response = self.client.get(MY_REPORTS_URL, {'status': 'PENDING'})
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(
            response.data['results'][0]['id'],
            self.pending.id
        )

        response = self.client.get(MY_REPORTS_URL, {'status': 'nonsense'})
        self.assertEqual(response.data['count'], 3)

    def test_search_matches_commodity_or_market(self):

        self.client.force_authenticate(user=self.contributor)

        response = self.client.get(MY_REPORTS_URL, {'search': 'rice'})
        self.assertEqual(
            [row['id'] for row in response.data['results']],
            [self.pending.id]
        )

        response = self.client.get(MY_REPORTS_URL, {'search': 'mnarani'})
        self.assertEqual(response.data['count'], 2)

    def test_category_filter_by_id_and_name(self):

        self.client.force_authenticate(user=self.contributor)

        response = self.client.get(
            MY_REPORTS_URL,
            {'category': self.grains.id}
        )
        self.assertEqual(
            [row['id'] for row in response.data['results']],
            [self.pending.id]
        )

        response = self.client.get(
            MY_REPORTS_URL,
            {'category': 'Vegetables'}
        )
        self.assertEqual(response.data['count'], 2)

    def test_ordering(self):

        self.client.force_authenticate(user=self.contributor)

        response = self.client.get(MY_REPORTS_URL, {'ordering': 'oldest'})
        self.assertEqual(
            [row['id'] for row in response.data['results']],
            [self.rejected.id, self.approved.id, self.pending.id]
        )

        response = self.client.get(MY_REPORTS_URL, {'ordering': 'price_high'})
        self.assertEqual(
            [row['id'] for row in response.data['results']],
            [self.pending.id, self.rejected.id, self.approved.id]
        )

    def test_pagination(self):

        for _ in range(4):
            PriceReport.objects.create(
                user=self.contributor,
                commodity=self.tomatoes,
                market=self.kilifi,
                price='60.00',
                quantity='1.000',
                unit='KG',
                date_observed=date(2026, 11, 29),
            )

        self.client.force_authenticate(user=self.contributor)

        response = self.client.get(MY_REPORTS_URL, {'page_size': 3})
        self.assertEqual(response.data['count'], 7)
        self.assertEqual(len(response.data['results']), 3)
        self.assertIsNotNone(response.data['next'])
        self.assertIsNone(response.data['previous'])

        response = self.client.get(
            MY_REPORTS_URL,
            {'page_size': 3, 'page': 3}
        )
        self.assertEqual(len(response.data['results']), 1)
        self.assertIsNone(response.data['next'])

    def test_page_size_zero_returns_every_row(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(MY_REPORTS_URL, {'page_size': 0})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 3)

    def test_retrieve_own_report_includes_latest_review_and_images(self):

        ReportReview.objects.create(
            report=self.rejected,
            admin=self.admin,
            decision=ReportReview.ReviewDecision.REJECTED,
            comments='Please add the variety.',
        )

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(
            f'/api/price-reports/reports/{self.rejected.id}/'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['category_id'], self.vegetables.id)
        self.assertEqual(response.data['latest_review']['decision'], 'REJECTED')
        self.assertEqual(
            response.data['latest_review']['comments'],
            'Please add the variety.'
        )
        self.assertEqual(
            response.data['latest_review']['reviewer_name'],
            'Site Admin'
        )
        self.assertEqual(response.data['images'], [])

    def test_mine_includes_latest_review_on_rejected_rows(self):

        ReportReview.objects.create(
            report=self.rejected,
            admin=self.admin,
            decision=ReportReview.ReviewDecision.REJECTED,
            comments='Please add the variety.',
        )

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(
            MY_REPORTS_URL,
            {'status': 'REJECTED', 'page_size': 5},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 1)

        row = response.data['results'][0]
        self.assertEqual(row['id'], self.rejected.id)
        self.assertEqual(row['latest_review']['decision'], 'REJECTED')
        self.assertEqual(
            row['latest_review']['comments'],
            'Please add the variety.',
        )
        self.assertEqual(
            row['latest_review']['reviewer_name'],
            'Site Admin',
        )

    def test_cannot_retrieve_another_contributors_report(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.get(
            f'/api/price-reports/reports/{self.other_report.id}/'
        )

        self.assertEqual(response.status_code, 404)


class MyReportsPageTests(TestCase):
    """Lightweight check that the endpoint is routable."""

    def test_mine_url_is_not_captured_as_a_report_id(self):

        response = self.client.get(MY_REPORTS_URL)
        self.assertEqual(response.status_code, 401)


class ReportImagePermissionTests(APITestCase):
    """Evidence images may only be modified or deleted by administrators."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='siteadmin',
            password='test-pass-123',
            full_name='Site Admin',
            phone='0700000010',
            user_type='CONTRIBUTOR',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='contributor',
            password='test-pass-123',
            full_name='Contributor One',
            phone='0700000011',
            user_type='CONTRIBUTOR',
        )

        cls.shopper = User.objects.create_user(
            username='shopper',
            password='test-pass-123',
            full_name='Shopper One',
            phone='0700000012',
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

        cls.report = PriceReport.objects.create(
            user=cls.contributor,
            commodity=commodity,
            market=market,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
        )

    def _create_image(self):
        return ReportImage.objects.create(
            report=self.report,
            image='price_reports/evidence.jpg',
        )

    def test_contributor_cannot_delete_image(self):

        image = self._create_image()
        self.client.force_authenticate(user=self.contributor)

        response = self.client.delete(
            f'/api/price-reports/images/{image.id}/'
        )

        self.assertEqual(response.status_code, 403)
        self.assertTrue(ReportImage.objects.filter(id=image.id).exists())

    def test_contributor_cannot_update_image(self):

        image = self._create_image()
        self.client.force_authenticate(user=self.contributor)

        response = self.client.patch(
            f'/api/price-reports/images/{image.id}/',
            {'image': 'price_reports/other.jpg'},
            format='json',
        )

        self.assertEqual(response.status_code, 403)

    def test_shopper_cannot_delete_image(self):

        image = self._create_image()
        self.client.force_authenticate(user=self.shopper)

        response = self.client.delete(
            f'/api/price-reports/images/{image.id}/'
        )

        self.assertEqual(response.status_code, 403)

    def test_anonymous_cannot_delete_image(self):

        image = self._create_image()

        response = self.client.delete(
            f'/api/price-reports/images/{image.id}/'
        )

        self.assertEqual(response.status_code, 401)

    def test_admin_can_delete_image(self):

        image = self._create_image()
        self.client.force_authenticate(user=self.admin)

        response = self.client.delete(
            f'/api/price-reports/images/{image.id}/'
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(ReportImage.objects.filter(id=image.id).exists())

    def _image_upload(self):
        buffer = BytesIO()
        Image.new("RGB", (4, 4), color=(0, 128, 0)).save(
            buffer,
            format="JPEG",
        )
        buffer.seek(0)

        return SimpleUploadedFile(
            "evidence.jpg",
            buffer.read(),
            content_type="image/jpeg",
        )

    @override_settings(MEDIA_ROOT=tempfile.mkdtemp())
    def test_contributor_can_upload_image_to_own_pending_report(self):

        self.client.force_authenticate(user=self.contributor)
        response = self.client.post(
            "/api/price-reports/images/",
            {"report": self.report.id, "image": self._image_upload()},
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(ReportImage.objects.count(), 1)
        self.assertEqual(ReportImage.objects.get().report_id, self.report.id)

    @override_settings(MEDIA_ROOT=tempfile.mkdtemp())
    def test_image_upload_rejected_for_reviewed_report(self):

        self.report.status = "APPROVED"
        self.report.save(update_fields=["status"])

        self.client.force_authenticate(user=self.contributor)
        response = self.client.post(
            "/api/price-reports/images/",
            {"report": self.report.id, "image": self._image_upload()},
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(ReportImage.objects.count(), 0)

    def test_admin_image_list_includes_report_context(self):

        self._create_image()
        self.client.force_authenticate(user=self.admin)

        response = self.client.get('/api/price-reports/images/')
        self.assertEqual(response.status_code, 200)

        rows = (
            response.data
            if isinstance(response.data, list)
            else response.data['results']
        )
        row = rows[0]

        self.assertEqual(row['report_commodity'], 'Tomatoes')
        self.assertEqual(row['report_category'], 'Vegetables')
        self.assertEqual(row['report_contributor'], 'Contributor One')
        self.assertEqual(row['report_market'], 'Kilifi Market')
        self.assertEqual(row['report_status'], 'PENDING')
        self.assertIn('report_notes', row)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(response.data['summary']['total'], 1)
        self.assertEqual(response.data['summary']['pending'], 1)
        self.assertEqual(response.data['summary']['reports_with_images'], 1)

    def test_admin_review_list_includes_report_context(self):

        ReportReview.objects.create(
            report=self.report,
            admin=self.admin,
            decision=ReportReview.ReviewDecision.REJECTED,
            comments='Needs a clearer photo.',
        )

        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/price-reports/reviews/')
        self.assertEqual(response.status_code, 200)

        rows = (
            response.data
            if isinstance(response.data, list)
            else response.data['results']
        )
        row = rows[0]

        self.assertEqual(row['report_commodity'], 'Tomatoes')
        self.assertEqual(row['report_category'], 'Vegetables')
        self.assertEqual(row['report_contributor'], 'Contributor One')
        self.assertEqual(row['report_market'], 'Kilifi Market')
        self.assertEqual(row['admin_name'], 'Site Admin')
        self.assertEqual(row['decision'], 'REJECTED')
        self.assertEqual(row['comments'], 'Needs a clearer photo.')
        self.assertIn('report_price', row)
        self.assertIn('report_unit', row)
        self.assertIn('report_submitted_at', row)
        self.assertEqual(response.data['summary']['total'], 1)
        self.assertEqual(response.data['summary']['rejected'], 1)
        self.assertEqual(response.data['reviewers'], ['Site Admin'])

        filtered = self.client.get(
            '/api/price-reports/reviews/',
            {'decision': 'REJECTED', 'search': 'Tomatoes'},
        )
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(filtered.data['count'], 1)

        excluded = self.client.get(
            '/api/price-reports/reviews/',
            {'decision': 'APPROVED'},
        )
        self.assertEqual(excluded.data['count'], 0)



class AdminReportListAPITests(APITestCase):
    """Staff report list: pagination and server-side filters."""

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username='listadmin',
            password='test-pass-123',
            full_name='List Admin',
            phone='0700000070',
            user_type='CONTRIBUTOR',
            is_staff=True,
        )

        cls.contributor = User.objects.create_user(
            username='listcontributor',
            password='test-pass-123',
            full_name='List Contributor',
            phone='0700000071',
            user_type='CONTRIBUTOR',
        )

        cls.shopper = User.objects.create_user(
            username='listshopper',
            password='test-pass-123',
            full_name='List Shopper',
            phone='0700000072',
            user_type='SHOPPER',
        )

        category = Category.objects.create(name='Vegetables')
        cls.tomatoes = Commodity.objects.create(
            name='Tomatoes',
            category=category,
        )
        cls.rice = Commodity.objects.create(name='Rice', category=category)
        market = Market.objects.create(name='Kilifi Market', location='Kilifi')

        cls.approved = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.tomatoes,
            market=market,
            price='80.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status='APPROVED',
        )
        cls.pending = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.tomatoes,
            market=market,
            price='90.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status='PENDING',
        )
        cls.rejected = PriceReport.objects.create(
            user=cls.contributor,
            commodity=cls.rice,
            market=market,
            price='150.00',
            quantity='1.000',
            unit='KG',
            date_observed=date.today(),
            status='REJECTED',
        )

    def test_staff_report_list_is_paginated(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            '/api/price-reports/reports/',
            {'page_size': 1},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 3)
        self.assertEqual(len(response.data['results']), 1)

    def test_staff_report_list_filters_by_status(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            '/api/price-reports/reports/',
            {'status': 'APPROVED'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(
            response.data['results'][0]['status'],
            'APPROVED',
        )

    def test_staff_report_list_filters_by_commodity(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            '/api/price-reports/reports/',
            {'commodity': self.tomatoes.id},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(
            {row['commodity'] for row in response.data['results']},
            {self.tomatoes.id},
        )

    def test_staff_report_list_filters_by_search(self):

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            '/api/price-reports/reports/',
            {'search': 'Rice'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(
            response.data['results'][0]['commodity_name'],
            'Rice',
        )

    def test_shoppers_see_only_approved_reports(self):

        self.client.force_authenticate(user=self.shopper)
        response = self.client.get('/api/price-reports/reports/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(
            response.data['results'][0]['status'],
            'APPROVED',
        )
