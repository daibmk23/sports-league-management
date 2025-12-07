from django.urls import path
from api.controllers import player_controller
from api.middleware.auth_middleware import is_player

urlpatterns = [
    path('profile/', is_player(player_controller.profile), name='player_profile'),
    path('stats/', is_player(player_controller.stats), name='player_stats'),
    path('incidents/', is_player(player_controller.incidents), name='player_incidents'),
    path('availability/', is_player(player_controller.availability), name='player_availability'),
]
