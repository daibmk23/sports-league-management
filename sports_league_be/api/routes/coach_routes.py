from django.urls import path
from api.controllers import coach_controller
from api.middleware.auth_middleware import is_coach

urlpatterns = [
    # Dashboard
    path('dashboard/', is_coach(coach_controller.dashboard), name='coach_dashboard'),
    
    # Squad
    path('squad/', is_coach(coach_controller.squad), name='coach_squad'),
    
    # Market & Transfers
    path('market/', is_coach(coach_controller.market), name='coach_market'),
    path('offers/', is_coach(coach_controller.my_offers), name='coach_offers'),
    path('offers/create/', is_coach(coach_controller.create_offer), name='coach_create_offer'),
    path('release-player/', is_coach(coach_controller.release_player), name='coach_release_player'),
    
    # Training
    path('trainings/', is_coach(coach_controller.trainings), name='coach_trainings'),
    path('trainings/create/', is_coach(coach_controller.create_training), name='coach_create_training'),
    path('trainings/<str:training_id>/participants/', is_coach(coach_controller.training_participants), name='coach_training_participants'),
    
    # Match Lineup
    path('matches/upcoming/', is_coach(coach_controller.upcoming_matches), name='coach_upcoming_matches'),
    path('matches/<str:match_id>/lineup/', is_coach(coach_controller.submit_lineup), name='coach_submit_lineup'),
    path('matches/<str:match_id>/events/', is_coach(coach_controller.match_events), name='coach_match_events'),
    path('medical-request/', is_coach(coach_controller.request_medical), name='coach_medical_request'),
    
    # Fixtures & Standings
    path('fixtures/', is_coach(coach_controller.fixtures), name='coach_fixtures'),
    path('standings/', is_coach(coach_controller.standings), name='coach_standings'),
]
