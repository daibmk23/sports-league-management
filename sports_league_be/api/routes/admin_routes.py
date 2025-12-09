from django.urls import path
from api.controllers import admin_controller
from api.middleware.auth_middleware import is_admin

urlpatterns = [
    # Dashboard
    path('dashboard/', is_admin(admin_controller.dashboard), name='admin_dashboard'),
    
    # League management
    path('leagues/', is_admin(admin_controller.leagues), name='admin_leagues'),
    path('leagues/create/', is_admin(admin_controller.create_league), name='admin_create_league'),
    path('leagues/<str:league_id>/', is_admin(admin_controller.league_detail), name='admin_league_detail'),
    path('leagues/<str:league_id>/start/', is_admin(admin_controller.start_league), name='admin_start_league'),
    path('leagues/<str:league_id>/advance-day/', is_admin(admin_controller.advance_day), name='admin_advance_day'),
    path('leagues/<str:league_id>/transfer-window/', is_admin(admin_controller.transfer_window), name='admin_transfer_window'),
    
    # Multi-league operations
    path('advance-all/', is_admin(admin_controller.advance_all_leagues), name='admin_advance_all'),
    
    # Team management
    path('teams/create/', is_admin(admin_controller.create_team), name='admin_create_team'),
    
    # Fixtures
    path('leagues/<str:league_id>/fixtures/', is_admin(admin_controller.fixtures), name='admin_fixtures'),
    path('matches/<str:match_id>/', is_admin(admin_controller.match_detail), name='admin_match_detail'),
    path('matches/<str:match_id>/referee/', is_admin(admin_controller.assign_referee), name='admin_assign_referee'),
    # compatibility with frontend helper which expects this path
    path('matches/<str:match_id>/assign-referee/', is_admin(admin_controller.assign_referee), name='admin_assign_referee_compat'),
    
    # Referees
    path('leagues/<str:league_id>/referees/', is_admin(admin_controller.referees), name='admin_referees'),
    # list all referees across leagues (frontend may call /admin/referees/)
    path('referees/', is_admin(admin_controller.referees_all), name='admin_referees_all'),
    
    # Standings & Teams
    path('leagues/<str:league_id>/standings/', is_admin(admin_controller.standings), name='admin_standings'),
    path('leagues/<str:league_id>/teams/', is_admin(admin_controller.teams), name='admin_teams'),
    # App state (system-wide current date)
    path('app-state/', is_admin(admin_controller.app_state), name='admin_app_state'),
    
    # Player history
    path('players/<str:player_id>/card-history/', is_admin(admin_controller.player_card_history), name='admin_player_card_history'),
    path('players/<str:player_id>/injury-history/', is_admin(admin_controller.player_injury_history), name='admin_player_injury_history'),
]
