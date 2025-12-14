"""
Referee Routes
/api/referee/...
"""
from django.urls import path
from api.controllers import referee_controller

urlpatterns = [
    # Dashboard
    path('dashboard', referee_controller.dashboard, name='referee_dashboard'),
    
    # Assigned matches
    path('matches', referee_controller.get_assigned_matches, name='get_assigned_matches'),
    path('matches/today', referee_controller.get_todays_matches, name='get_todays_matches'),
    path('matches/<str:match_id>', referee_controller.get_match_details, name='get_match_details'),
    
    # Match reporting
    path('matches/<str:match_id>/start', referee_controller.start_match, name='start_match'),
    path('matches/<str:match_id>/events', referee_controller.add_event, name='add_event'),
    path('matches/<str:match_id>/finalize', referee_controller.finalize_match, name='finalize_match'),
    path('events/<str:event_id>', referee_controller.delete_event, name='delete_event'),
    
    # Statistics
    path('stats', referee_controller.get_stats, name='referee_stats'),
    
    # Standings
    path('standings', referee_controller.get_standings, name='referee_standings'),
    
    # Seasons
    path('seasons', referee_controller.get_seasons, name='referee_seasons'),
]
