"""Class-based authentication API views."""

from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import AuthUserSerializer, LoginSerializer


def auth_response(user, token):
    """Keep the login response stable and free of sensitive user fields."""
    return {
        'user': AuthUserSerializer(user).data,
        'token': token.key,
        'token_type': 'Token',
    }


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        # Django's built-in User model uses last_login. A last_login_at field
        # would require a custom user model and migration.
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])
        token, _created = Token.objects.get_or_create(user=user)
        return Response(auth_response(user, token))


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'user': AuthUserSerializer(request.user).data})


class SignoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'message': 'Signed out.'})
