from django.urls import path
from api.controllers import match_controller
from api.middleware.auth_middleware import is_authenticated

urlpatterns = [
    path('list/', is_authenticated(match_controller.get_matches), name='match_list'),
]
