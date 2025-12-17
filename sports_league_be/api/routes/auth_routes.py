"""
Auth Routes
/api/auth/...
"""
from django.urls import path
from api.controllers import auth_controller

urlpatterns = [
    path('login', auth_controller.login, name='login'),
    path('login/', auth_controller.login, name='login_slash'),
    path('register', auth_controller.register, name='register'),
    path('register/', auth_controller.register, name='register_slash'),
    path('next-id/', auth_controller.next_id, name='next_id'),
    path('next-id', auth_controller.next_id, name='next_id_no_slash'),
    path('registration-options', auth_controller.get_registration_options, name='registration_options'),
    path('registration-options/', auth_controller.get_registration_options, name='registration_options_slash'),
    path('me', auth_controller.me, name='me'),
    path('me/', auth_controller.me, name='me_slash'),
]
