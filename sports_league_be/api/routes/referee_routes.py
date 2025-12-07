from django.urls import path
from api.controllers import referee_controller
from api.middleware.auth_middleware import is_referee

urlpatterns = [
    path('dashboard/', is_referee(referee_controller.dashboard), name='referee_dashboard'),
    path('matches/', is_referee(referee_controller.matches), name='referee_matches'),
    path('matches/<str:match_id>/', is_referee(referee_controller.match_detail), name='referee_match_detail'),
    path('matches/<str:match_id>/goal/', is_referee(referee_controller.record_goal), name='referee_record_goal'),
    path('matches/<str:match_id>/card/', is_referee(referee_controller.record_card), name='referee_record_card'),
]
