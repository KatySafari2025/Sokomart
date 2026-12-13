"""Credential-free test settings.

Run the suite without MySQL privileges or a live MySQL server:

    cd backend/Soko
    DJANGO_SETTINGS_MODULE=Soko.settings_test ../new/bin/python manage.py test

The MySQL configuration remains the canonical environment; this module only
makes automated checks reproducible on machines that cannot create databases.
"""

from .settings import *  # noqa: F401,F403

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
        'TEST': {'NAME': ':memory:'},
    }
}

PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.MD5PasswordHasher',
]
