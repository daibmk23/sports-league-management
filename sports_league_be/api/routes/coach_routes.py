from django.urls import path
from api.controllers import coach_controller
from api.middleware.auth_middleware import is_coach

urlpatterns = [
    path('dashboard/', is_coach(coach_controller.dashboard), name='coach_dashboard'),
]
