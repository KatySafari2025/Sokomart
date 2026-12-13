from django.contrib import admin
from .models import PriceReport, ReportReview, ReportImage

# Register your models here.
admin.site.register(PriceReport)
admin.site.register(ReportReview)
admin.site.register(ReportImage)


