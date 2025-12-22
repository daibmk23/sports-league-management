"""
Medical Routes
/api/medical/...
"""
from django.urls import path
from api.controllers import medical_controller

urlpatterns = [
    # Dashboard
    path('dashboard', medical_controller.dashboard, name='medical_dashboard'),
    
    # Player health management
    path('players', medical_controller.get_players, name='get_players'),
    path('injured', medical_controller.get_injured_players, name='get_injured_players'),
    path('players/<str:player_id>/injury', medical_controller.update_injury, name='update_injury'),
    path('players/<str:player_id>/clear-injury', medical_controller.clear_injury, name='clear_injury'),
    path('players/<str:player_id>/match-injury', medical_controller.set_match_injury, name='set_match_injury'),
    path('players/<str:player_id>/recovery-date', medical_controller.update_recovery_date, name='update_recovery_date'),
    
    # Injury records (new)
    path('injuries', medical_controller.get_injuries, name='get_injuries'),
    path('injuries/add', medical_controller.add_injury, name='add_injury'),
    path('injuries/add-details', medical_controller.add_injury_details, name='add_injury_details'),
    path('injuries/<str:injury_id>/recover', medical_controller.mark_injury_recovered, name='mark_injury_recovered'),
    
    # Approvals
    path('approvals', medical_controller.get_pending_approvals, name='get_pending_approvals'),
    path('approvals/<str:request_id>/respond', medical_controller.respond_to_approval, name='respond_to_approval'),
    path('approvals/history', medical_controller.get_approval_history, name='approval_history'),
    
    # Match injuries
    path('match-injuries', medical_controller.get_match_injuries, name='get_match_injuries'),
    
    # Clearance requests (from coaches)
    path('clearance-requests', medical_controller.get_clearance_requests, name='get_clearance_requests'),
    path('clearance-requests/<str:request_id>/process', medical_controller.process_clearance_request, name='process_clearance_request'),
    
    # Fixtures & standings
    path('fixtures', medical_controller.get_fixtures, name='medical_fixtures'),
    path('standings', medical_controller.get_standings, name='medical_standings'),
]
