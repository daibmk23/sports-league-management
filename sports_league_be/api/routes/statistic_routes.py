from django.urls import path
from api.controllers import statistic_controller
from api.middleware.auth_middleware import is_authenticated

urlpatterns = [
    path('player-stats/', is_authenticated(statistic_controller.get_player_stats), name='player_stats'),
    path('standings/', is_authenticated(statistic_controller.get_standings), name='standings'),
]
