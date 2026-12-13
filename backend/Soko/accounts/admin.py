from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Favorite, Notification

# Register your models here.
admin.site.register(User, UserAdmin)
admin.site.register(Favorite)
admin.site.register(Notification)

