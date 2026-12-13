from django.urls import path

from .views import LoginView, ProfileView, SignoutView

urlpatterns = [
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/token/', LoginView.as_view(), name='token-obtain'),
    path('auth/me/', ProfileView.as_view(), name='current-user'),
    path('auth/logout/', SignoutView.as_view(), name='logout'),
]
