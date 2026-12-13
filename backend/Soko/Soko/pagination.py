from rest_framework.pagination import PageNumberPagination


class AdminPagination(PageNumberPagination):
    """Shared pagination for administrator list endpoints.

    Passing page_size=0 returns every matching row (used for exports).
    """

    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        if request.query_params.get(self.page_size_query_param) == '0':
            return None

        return super().paginate_queryset(queryset, request, view=view)
