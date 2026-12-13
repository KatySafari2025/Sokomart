
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.db import models
from .models import Favorite, Notification

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={'input_type': 'password'}
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'full_name',
            'email',
            'phone',
            'user_type',
            'password',
        ]
        read_only_fields = ['id']

    def validate_user_type(self, value):
        if value not in [
            User.UserType.SHOPPER,
            User.UserType.CONTRIBUTOR
        ]:
            raise serializers.ValidationError(
                "Invalid account type."
            )
        return value

    def create(self, validated_data):
        password = validated_data.pop('password')

        user = User(**validated_data)
        user.set_password(password)
        user.save()

        return user


class UserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'full_name',
            'email',
            'phone',
            'user_type',
            'is_staff',
            'date_joined',
        ]
        read_only_fields = [
            'id',
            'username',
            'user_type',
            'is_staff',
            'date_joined',
        ]


class AdminUserSerializer(serializers.ModelSerializer):
    """Administrator view of a user account, with contribution totals."""

    report_count = serializers.IntegerField(read_only=True)
    approved_count = serializers.IntegerField(read_only=True)
    pending_count = serializers.IntegerField(read_only=True)
    rejected_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'full_name',
            'email',
            'phone',
            'user_type',
            'is_active',
            'is_staff',
            'date_joined',
            'report_count',
            'approved_count',
            'pending_count',
            'rejected_count',
        ]

        read_only_fields = [
            'id',
            'username',
            'date_joined',
            'is_staff',
            'report_count',
            'approved_count',
            'pending_count',
            'rejected_count',
        ]

    def validate_user_type(self, value):
        if value not in [User.UserType.SHOPPER, User.UserType.CONTRIBUTOR]:
            raise serializers.ValidationError('Invalid account type.')
        return value


class FavoriteSerializer(serializers.ModelSerializer):

    commodity_name = serializers.CharField(
        source='commodity.name',
        read_only=True
    )

    class Meta:
        model = Favorite
        fields = [
            'id',
            'commodity',
            'commodity_name',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class NotificationSerializer(serializers.ModelSerializer):

    notification_type_label = serializers.CharField(
        source='get_notification_type_display',
        read_only=True
    )

    class Meta:
        model = Notification
        fields = [
            'id',
            'title',
            'message',
            'notification_type',
            'notification_type_label',
            'is_read',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'title',
            'message',
            'notification_type',
            'notification_type_label',
            'created_at',
        ]


class AdminNotificationSerializer(serializers.ModelSerializer):
    """Administrator view: any user's notification plus recipient context."""

    user_name = serializers.CharField(source='user.full_name', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    user_type = serializers.CharField(source='user.user_type', read_only=True)
    notification_type_label = serializers.CharField(
        source='get_notification_type_display',
        read_only=True
    )

    class Meta:
        model = Notification
        fields = [
            'id',
            'user',
            'user_name',
            'username',
            'user_type',
            'title',
            'message',
            'notification_type',
            'notification_type_label',
            'is_read',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'user',
            'user_name',
            'username',
            'user_type',
            'title',
            'message',
            'notification_type',
            'notification_type_label',
            'created_at',
        ]


class AdminNotificationCreateSerializer(serializers.Serializer):
    """Payload for sending a notification to an audience."""

    class Audience(models.TextChoices):
        ALL = 'ALL', 'All users'
        SHOPPER = 'SHOPPER', 'All shoppers'
        CONTRIBUTOR = 'CONTRIBUTOR', 'All contributors'
        USER = 'USER', 'Individual user'

    title = serializers.CharField(max_length=150)
    message = serializers.CharField()
    notification_type = serializers.ChoiceField(
        choices=Notification.NotificationType.choices
    )
    audience = serializers.ChoiceField(choices=Audience.choices)
    user_id = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if attrs['audience'] == self.Audience.USER:
            if not attrs.get('user_id'):
                raise serializers.ValidationError({
                    'user_id': 'Select a recipient for an individual notification.'
                })

            if not User.objects.filter(pk=attrs['user_id']).exists():
                raise serializers.ValidationError({
                    'user_id': 'That user does not exist.'
                })

        return attrs
