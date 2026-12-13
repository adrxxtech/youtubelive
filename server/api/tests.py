from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.authtoken.models import Token


class AuthenticationApiTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            'streamer', password='safe-password-123'
        )

    def test_login_returns_serialized_user_and_token(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'streamer', 'password': 'safe-password-123',
        }, content_type='application/json')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user']['username'], 'streamer')
        self.assertIn('last_login', response.json()['user'])
        self.assertEqual(response.json()['token_type'], 'Token')
        self.assertTrue(Token.objects.filter(user=self.user, key=response.json()['token']).exists())

    def test_profile_requires_and_accepts_token_authentication(self):
        token = Token.objects.create(user=self.user)
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)
        response = self.client.get('/api/auth/me/', HTTP_AUTHORIZATION=f'Token {token.key}')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user']['username'], 'streamer')

    def test_signout_deletes_user_tokens(self):
        token = Token.objects.create(user=self.user)
        response = self.client.post('/api/auth/logout/', HTTP_AUTHORIZATION=f'Token {token.key}')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['message'], 'Signed out.')
        self.assertFalse(Token.objects.filter(user=self.user).exists())

    def test_invalid_login_is_rejected(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'streamer', 'password': 'wrong-password',
        }, content_type='application/json')

        self.assertEqual(response.status_code, 400)
