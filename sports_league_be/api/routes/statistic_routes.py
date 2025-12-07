from django.urls import path
from api.controllers import statistic_controller

urlpatterns = [
    # Made public to avoid 401s on dashboards; add auth wrapper back if needed
    path('player-stats/', statistic_controller.get_player_stats, name='player_stats'),
    path('standings/', statistic_controller.get_standings, name='standings'),
]
