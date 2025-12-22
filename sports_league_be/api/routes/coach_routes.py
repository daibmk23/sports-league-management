"""
Coach Routes
/api/coach/...
"""
from django.urls import path
from api.controllers import coach_controller

urlpatterns = [
    # Dashboard
    path('dashboard', coach_controller.dashboard, name='coach_dashboard'),
    
    # Squad management
    path('squad', coach_controller.get_squad, name='get_squad'),
    path('players/<str:player_id>/release', coach_controller.release_player, name='release_player'),
    
    # Transfer market
    path('market', coach_controller.get_market, name='get_market'),
    path('players/<str:player_id>/list', coach_controller.list_player, name='list_player'),
    path('players/<str:player_id>/unlist', coach_controller.unlist_player, name='unlist_player'),
    path('offers', coach_controller.make_offer, name='make_offer'),
    path('offers/incoming', coach_controller.get_incoming_offers, name='get_incoming_offers'),
    path('offers/outgoing', coach_controller.get_outgoing_offers, name='get_outgoing_offers'),
    path('offers/<str:offer_id>/accept', coach_controller.accept_offer, name='accept_offer'),
    path('offers/<str:offer_id>/cancel', coach_controller.cancel_offer, name='cancel_offer'),
    path('offers/<str:offer_id>/respond', coach_controller.accept_offer, name='respond_offer'),  # Alias
    
    # Lineup
    path('matches/<str:match_id>/available', coach_controller.get_available_for_lineup, name='get_available_for_lineup'),
    path('matches/<str:match_id>/lineup', coach_controller.submit_lineup, name='submit_lineup'),
    path('matches/<str:match_id>/lineup/view', coach_controller.get_lineup, name='get_lineup'),
    path('medical-approval', coach_controller.request_medical_approval, name='request_medical_approval'),
    
    # Training - new comprehensive routes
    path('trainings', coach_controller.get_trainings, name='get_trainings'),
    path('trainings/stats', coach_controller.get_training_stats, name='get_training_stats'),
    path('trainings/create', coach_controller.create_training, name='create_training'),
    path('trainings/<str:training_id>', coach_controller.get_training, name='get_training'),
    path('trainings/<str:training_id>/update', coach_controller.update_training, name='update_training'),
    path('trainings/<str:training_id>/invite', coach_controller.invite_players_to_training, name='invite_players_to_training'),
    path('trainings/<str:training_id>/players/<str:player_id>/remove', coach_controller.remove_player_from_training, name='remove_player_from_training'),
    
    # Legacy training routes (backward compatibility)
    path('training', coach_controller.create_training, name='create_training_legacy'),
    path('training/stats', coach_controller.get_training_stats, name='get_training_stats_legacy'),
    
    # Fixtures & standings
    path('fixtures', coach_controller.get_fixtures, name='coach_fixtures'),
    path('matches', coach_controller.get_fixtures, name='coach_matches'),  # Alias for frontend compatibility
    path('standings', coach_controller.get_standings, name='coach_standings'),
    
    # Transfer Activities
    path('activities', coach_controller.get_my_activities, name='get_my_activities'),
    path('activities/read', coach_controller.mark_activities_read, name='mark_activities_read'),
    path('transfer-status', coach_controller.get_transfer_window_status, name='get_transfer_window_status'),
    
    # Clearance Requests (for injured players)
    path('clearance/injured-players', coach_controller.get_injured_players_for_clearance, name='get_injured_players_for_clearance'),
    path('clearance/matches', coach_controller.get_matches_for_clearance, name='get_matches_for_clearance'),
    path('clearance/request', coach_controller.request_clearance, name='request_clearance'),
    path('clearance/requests', coach_controller.get_my_clearance_requests, name='get_my_clearance_requests'),
]
