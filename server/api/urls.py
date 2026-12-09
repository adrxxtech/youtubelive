from django.urls import path

from . import views

urlpatterns = [
    path('auth/login/', views.login_view, name='login'),
    path('auth/logout/', views.logout_view, name='logout'),
    path('auth/me/', views.current_user, name='current-user'),
    path('system/network/', views.network_usage, name='network-usage'),
    path('streams/', views.streams, name='streams'),
    path('streams/bulk/', views.bulk_streams, name='bulk-streams'),
    path('streams/<str:stream_id>/', views.stream_detail, name='stream-detail'),
]
