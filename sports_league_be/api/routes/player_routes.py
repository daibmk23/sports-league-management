"""
Player Routes
/api/player/...
"""
from django.urls import path
from api.controllers import player_controller

urlpatterns = [
    # Dashboard & profile
    path('dashboard', player_controller.dashboard, name='player_dashboard'),
    path('profile', player_controller.get_profile, name='player_profile'),
    
    # Statistics
    path('stats', player_controller.get_statistics, name='player_stats'),
    path('history', player_controller.get_match_history, name='match_history'),
    
    # Transfer offers (free agent)
    path('offers', player_controller.get_offers, name='get_offers'),
    path('offers/<str:offer_id>/respond', player_controller.respond_to_offer, name='respond_to_offer'),
    path('offers/<str:offer_id>/accept', player_controller.accept_offer, name='accept_offer'),
    
    # Training
    path('training', player_controller.get_training_invitations, name='get_training_invitations'),
    path('training/<str:participation_id>/respond', player_controller.respond_to_training, name='respond_to_training'),
    path('training/stats', player_controller.get_training_attendance_stats, name='training_attendance_stats'),
    
    # Fixtures & standings
    path('fixtures', player_controller.get_fixtures, name='player_fixtures'),
    path('standings', player_controller.get_standings, name='player_standings'),
    
    # Market status (legacy)
    path('market-status', player_controller.get_market_status, name='market_status'),
    
    # Marketplace (full access for free agents)
    path('marketplace', player_controller.get_marketplace, name='marketplace'),
    path('market-value', player_controller.set_market_value, name='set_market_value'),
]

