
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator
from decimal import Decimal


from commodities.models import Commodity
from markets.models import Market



class PriceReport(models.Model):

    class ReportStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'

    class MeasurementUnit(models.TextChoices):
        KG = 'KG', 'Kilogram'
        GRAM = 'GRAM', 'Gram'
        LITRE = 'LITRE', 'Litre'
        ML = 'ML', 'Millilitre'
        PIECE = 'PIECE', 'Piece'
        BUNCH = 'BUNCH', 'Bunch'
        PACKET = 'PACKET', 'Packet'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='price_reports'
    )

    commodity = models.ForeignKey(
        Commodity,
        on_delete=models.PROTECT,
        related_name='price_reports'
    )

    market = models.ForeignKey(
        Market,
        on_delete=models.PROTECT,
        related_name='price_reports'
    )

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))]
    )

    quantity = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        default=1,
        validators=[MinValueValidator(Decimal('0.001'))]
    )

    unit = models.CharField(
        max_length=10,
        choices=MeasurementUnit.choices
    )

    date_observed = models.DateField()

    notes = models.TextField(
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=10,
        choices=ReportStatus.choices,
        default=ReportStatus.PENDING
    )

    submitted_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.commodity.name} - KSh {self.price}"




class ReportReview(models.Model):

    class ReviewDecision(models.TextChoices):
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'

    report = models.ForeignKey(
        PriceReport,
        on_delete=models.PROTECT,
        related_name='reviews'
    )

    admin = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='report_reviews'
    )

    decision = models.CharField(
        max_length=10,
        choices=ReviewDecision.choices
    )

    comments = models.TextField(
        blank=True,
        null=True
    )

    reviewed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.report} - {self.decision}"



class ReportImage(models.Model):

    report = models.ForeignKey(
        PriceReport,
        on_delete=models.CASCADE,
        related_name='images'
    )

    image = models.ImageField(
        upload_to='price_reports/',
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image for {self.report}"


