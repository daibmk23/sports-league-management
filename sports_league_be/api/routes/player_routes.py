from django.urls import path
from api.controllers import player_controller
from api.middleware.auth_middleware import is_player

urlpatterns = [
    path('profile/', is_player(player_controller.profile), name='player_profile'),
]
