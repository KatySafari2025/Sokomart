
from django.db import models

# Create your models here.

class Market(models.Model):

    name = models.CharField(max_length=100, unique=True)

    county = models.CharField(
        max_length=100,
        default="Kilifi"
    )

    location = models.CharField(max_length=150)

    description = models.TextField(blank=True, null=True)

    image = models.ImageField(
        upload_to='markets/',
        blank=True,
        null=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


