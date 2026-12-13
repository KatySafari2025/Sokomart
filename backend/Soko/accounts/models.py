
from django.contrib.auth.models import AbstractUser
from django.db import models



# Create your models here.

class User(AbstractUser):

    class UserType(models.TextChoices):
        SHOPPER = 'SHOPPER', 'Shopper'
        CONTRIBUTOR = 'CONTRIBUTOR', 'Contributor'

    full_name = models.CharField(max_length=150)

    phone = models.CharField(max_length=15, unique=True)

    user_type = models.CharField(
        max_length=15,
        choices=UserType.choices,
        default=UserType.SHOPPER
    )

    def __str__(self):
        return f"{self.full_name} ({self.user_type})"





class Favorite(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='favorites'
    )

    commodity = models.ForeignKey(
        'commodities.Commodity',
        on_delete=models.CASCADE,
        related_name='favorited_by'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'commodity'],
                name='unique_user_favorite'
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.commodity.name}"





class Notification(models.Model):

    class NotificationType(models.TextChoices):
        APPROVAL = 'APPROVAL', 'Report Approved'
        REJECTION = 'REJECTION', 'Report Rejected'
        GENERAL = 'GENERAL', 'General'
        PRICE_UPDATE = 'PRICE_UPDATE', 'Price Update'
        ACCOUNT = 'ACCOUNT', 'Account'
        SYSTEM = 'SYSTEM', 'System'

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications'
    )

    title = models.CharField(max_length=150)

    message = models.TextField()

    notification_type = models.CharField(
        max_length=15,
        choices=NotificationType.choices,
        default=NotificationType.GENERAL
    )

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.title}"
