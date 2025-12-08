from django.urls import path
from api.controllers import admin_controller
from api.middleware.auth_middleware import is_admin

urlpatterns = [
    # Apply is_admin wrapper to the controller view
    path('dashboard/', is_admin(admin_controller.dashboard), name='admin_dashboard'),
    path('matches/', is_admin(admin_controller.matches), name='admin_matches'),
    path('matches/<str:match_id>/', is_admin(admin_controller.match_detail), name='admin_match_detail'),
    path('matches/<str:match_id>/referee/', is_admin(admin_controller.match_referee), name='admin_match_referee'),
    path('league/<str:league_id>/standings/', is_admin(admin_controller.league_standings), name='admin_league_standings'),
    path('teams/', is_admin(admin_controller.teams), name='admin_teams'),
    path('players/', is_admin(admin_controller.players), name='admin_players'),
    path('teams/assign/', is_admin(admin_controller.assign_player_team), name='admin_assign_player_team'),
    path('referees/', is_admin(admin_controller.referees), name='admin_referees'),
]
