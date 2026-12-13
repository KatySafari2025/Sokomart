
from django.db import models


# Create your models here.

class Category(models.Model):

    name = models.CharField(max_length=50, unique=True)

    description = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Commodity(models.Model):

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='commodities'
    )

    name = models.CharField(max_length=100)

    description = models.TextField(blank=True, null=True)

    image = models.ImageField(
        upload_to='commodities/',
        blank=True,
        null=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
      constraints = [
        models.UniqueConstraint(
            fields=['category', 'name'],
            name='unique_commodity_per_category'
        )
    ]

    def __str__(self):
        return self.name


