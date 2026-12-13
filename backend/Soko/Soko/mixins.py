from django.db.models.deletion import ProtectedError
from rest_framework import status
from rest_framework.response import Response


class ProtectedDeleteMixin:
    """
    Turns a PROTECTed foreign-key relationship into a readable 400 instead of
    an unhandled ProtectedError (HTTP 500).
    """

    protected_delete_message = 'This record is in use and cannot be deleted.'

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()

        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {'error': self.protected_delete_message},
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(status=status.HTTP_204_NO_CONTENT)
