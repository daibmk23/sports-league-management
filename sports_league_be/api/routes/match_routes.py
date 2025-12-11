from django.urls import path
from api.controllers import match_controller
from api.middleware.auth_middleware import is_authenticated

urlpatterns = [
    path('list/', is_authenticated(match_controller.get_matches), name='match_list'),
    path('<str:match_id>/', is_authenticated(match_controller.get_match_detail), name='match_detail'),
    path('events/<str:match_id>/', is_authenticated(match_controller.get_match_events), name='match_events'),
]
