from django.urls import path
from api.controllers import medical_controller
from api.middleware.auth_middleware import is_medical_staff

urlpatterns = [
    path('dashboard/', is_medical_staff(medical_controller.dashboard), name='medical_dashboard'),
]
