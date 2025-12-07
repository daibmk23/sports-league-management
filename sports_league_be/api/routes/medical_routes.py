from django.urls import path
from api.controllers import medical_controller
from api.middleware.auth_middleware import is_medical_staff

urlpatterns = [
    path('dashboard/', is_medical_staff(medical_controller.dashboard), name='medical_dashboard'),
    path('injuries/', is_medical_staff(medical_controller.injuries), name='medical_injuries'),
    path('injuries/treat/', is_medical_staff(medical_controller.treat_injury), name='medical_treat_injury'),
    path('approvals/', is_medical_staff(medical_controller.approvals), name='medical_approvals'),
    path('approvals/<str:approval_id>/approve/', is_medical_staff(medical_controller.approve), name='medical_approve'),
]
