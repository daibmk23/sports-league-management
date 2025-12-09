from django.urls import path
from api.controllers import player_controller
from api.middleware.auth_middleware import is_player

urlpatterns = [
    # Dashboard
    path('dashboard/', is_player(player_controller.dashboard), name='player_dashboard'),
    
    # Profile & Stats
    path('profile/', is_player(player_controller.profile), name='player_profile'),
    path('stats/', is_player(player_controller.stats), name='player_stats'),
    path('match-stats/', is_player(player_controller.match_stats), name='player_match_stats'),
    
    # Injuries & Cards
    path('injuries/', is_player(player_controller.injuries), name='player_injuries'),
    path('cards/', is_player(player_controller.cards), name='player_cards'),
    
    # Fixtures & Standings
    path('fixtures/', is_player(player_controller.fixtures), name='player_fixtures'),
    path('standings/', is_player(player_controller.standings), name='player_standings'),
    
    # Training
    path('training-invitations/', is_player(player_controller.training_invitations), name='player_training_invitations'),
    path('training/<str:participation_id>/respond/', is_player(player_controller.respond_training), name='player_respond_training'),
]
