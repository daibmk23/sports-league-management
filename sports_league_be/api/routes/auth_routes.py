from django.urls import path
from api.controllers import auth_controller

urlpatterns = [
    path('register/', auth_controller.register, name='register'),
    path('login/', auth_controller.login, name='login'),
]
