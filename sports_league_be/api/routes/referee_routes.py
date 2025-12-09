from django.urls import path
from api.controllers import referee_controller
from api.middleware.auth_middleware import is_referee

urlpatterns = [
    # Dashboard
    path('dashboard/', is_referee(referee_controller.dashboard), name='referee_dashboard'),
    
    # Match listing
    path('matches/', is_referee(referee_controller.matches), name='referee_matches'),
    path('matches/today/', is_referee(referee_controller.todays_match), name='referee_todays_match'),
    
    # Match details and players
    path('matches/<str:match_id>/', is_referee(referee_controller.match_detail), name='referee_match_detail'),
    path('matches/<str:match_id>/players/', is_referee(referee_controller.match_players), name='referee_match_players'),
    
    # Match control
    path('matches/<str:match_id>/start/', is_referee(referee_controller.start_match), name='referee_start_match'),
    path('matches/<str:match_id>/end/', is_referee(referee_controller.end_match), name='referee_end_match'),
    
    # Event recording
    path('matches/<str:match_id>/goal/', is_referee(referee_controller.record_goal), name='referee_record_goal'),
    path('matches/<str:match_id>/card/', is_referee(referee_controller.record_card), name='referee_record_card'),
    path('matches/<str:match_id>/injury/', is_referee(referee_controller.record_injury), name='referee_record_injury'),
]
