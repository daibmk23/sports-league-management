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
    path('leagues/<str:league_id>/fixtures', admin_controller.get_fixtures, name='get_fixtures'),
    path('leagues/<str:league_id>/referees', admin_controller.get_referees, name='get_referees'),
    path('leagues/<str:league_id>/standings', admin_controller.get_standings, name='get_standings'),
    path('leagues/<str:league_id>/top-scorers', admin_controller.get_top_scorers, name='get_top_scorers'),
    
    # Teams
    path('teams', admin_controller.get_teams, name='get_teams'),
    path('teams/create', admin_controller.create_team, name='create_team'),
    
    # Match referee assignment
    path('matches/<str:match_id>/assign-referee', admin_controller.assign_referee, name='assign_referee'),
]
