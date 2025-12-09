from django.urls import path
from api.controllers import auth_controller

urlpatterns = [
    path('register/', auth_controller.register, name='register'),
    path('login/', auth_controller.login, name='login'),
    path('delete/', auth_controller.delete_account, name='delete_account'),
    path('next-id/', auth_controller.next_user_id, name='next_user_id'),
    path('teams/', auth_controller.get_teams, name='get_teams'),
    path('leagues/', auth_controller.get_leagues, name='leagues'),
]
