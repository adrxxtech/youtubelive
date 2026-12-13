from django.contrib.auth import authenticate
from rest_framework import serializers


class AuthUserSerializer(serializers.Serializer):
    """Public representation of an authenticated Django user."""

    id = serializers.IntegerField(read_only=True)
    username = serializers.CharField(read_only=True)
    last_login = serializers.DateTimeField(read_only=True, allow_null=True)


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(trim_whitespace=True, max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        request = self.context.get('request')
        user = authenticate(
            request,
            username=attrs['username'],
            password=attrs['password'],
        )
        if user is None:
            raise serializers.ValidationError({'detail': 'Invalid username or password.'})
        if not user.is_active:
            raise serializers.ValidationError({'detail': 'This account is inactive.'})
        attrs['user'] = user
        return attrs
