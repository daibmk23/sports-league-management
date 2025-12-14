"""
Admin Routes
/api/admin/...
"""
from django.urls import path
from api.controllers import admin_controller

urlpatterns = [
    # System state
    path('state', admin_controller.get_app_state, name='get_app_state'),
    path('advance-day', admin_controller.advance_day, name='advance_day'),
    
    # Leagues
    path('leagues', admin_controller.get_leagues, name='get_leagues'),
    path('leagues/create', admin_controller.create_league, name='create_league'),
    path('leagues/<str:league_id>', admin_controller.get_league, name='get_league'),
    path('leagues/<str:league_id>/season-check', admin_controller.check_season_conditions, name='check_season_conditions'),
    path('leagues/<str:league_id>/start-season', admin_controller.start_season, name='start_season'),
    path('leagues/<str:league_id>/reset-season', admin_controller.reset_season, name='reset_season'),
    path('leagues/<str:league_id>/cancel-season', admin_controller.cancel_season, name='cancel_season'),
    path('leagues/<str:league_id>/start-new-season', admin_controller.start_new_season, name='start_new_season'),
    path('leagues/<str:league_id>/fixtures', admin_controller.get_fixtures, name='get_fixtures'),
    path('leagues/<str:league_id>/referees', admin_controller.get_referees, name='get_referees'),
    path('leagues/<str:league_id>/delete', admin_controller.delete_league, name='delete_league'),
    path('leagues/<str:league_id>/cancel-season', admin_controller.cancel_season, name='cancel_season'),
    path('leagues/<str:league_id>/standings', admin_controller.get_standings_by_season, name='get_standings'),
    path('leagues/<str:league_id>/top-scorers', admin_controller.get_top_scorers, name='get_top_scorers'),
    path('leagues/<str:league_id>/player-statistics', admin_controller.get_season_player_statistics, name='get_season_player_statistics'),
    path('leagues/<str:league_id>/seasons', admin_controller.get_seasons, name='get_seasons'),
    path('leagues/<str:league_id>/matches', admin_controller.get_matches, name='get_matches'),
    
    # Teams
    path('teams', admin_controller.get_teams, name='get_teams'),
    path('teams/create', admin_controller.create_team, name='create_team'),
    
    # Match management
    path('matches/<str:match_id>/assign-referee', admin_controller.assign_referee, name='assign_referee'),
    path('matches/<str:match_id>/statistics', admin_controller.get_match_statistics, name='get_match_statistics'),
]
