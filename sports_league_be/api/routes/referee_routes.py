from django.urls import path
from api.controllers import referee_controller
from api.middleware.auth_middleware import is_referee

urlpatterns = [
    path('dashboard/', is_referee(referee_controller.dashboard), name='referee_dashboard'),
]
