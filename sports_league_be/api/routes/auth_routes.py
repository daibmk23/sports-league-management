"""
Auth Routes
/api/auth/...
"""
from django.urls import path
from api.controllers import auth_controller

urlpatterns = [
    path('login', auth_controller.login, name='login'),
    path('register', auth_controller.register, name='register'),
    path('registration-options', auth_controller.get_registration_options, name='registration_options'),
    path('me', auth_controller.me, name='me'),
]
