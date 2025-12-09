from django.urls import path
from api.controllers import medical_controller
from api.middleware.auth_middleware import is_medical_staff

urlpatterns = [
    # Dashboard
    path('dashboard/', is_medical_staff(medical_controller.dashboard), name='medical_dashboard'),
    
    # Injuries
    path('injuries/', is_medical_staff(medical_controller.injuries), name='medical_injuries'),
    path('injuries/history/', is_medical_staff(medical_controller.injury_history), name='medical_injury_history'),
    path('injuries/<str:injury_id>/treat/', is_medical_staff(medical_controller.treat_injury), name='medical_treat_injury'),
    
    # Approvals
    path('approvals/', is_medical_staff(medical_controller.approvals), name='medical_approvals'),
    path('approvals/<str:approval_id>/respond/', is_medical_staff(medical_controller.respond_approval), name='medical_respond_approval'),
    
    # Fixtures & Standings
    path('fixtures/', is_medical_staff(medical_controller.fixtures), name='medical_fixtures'),
    path('standings/', is_medical_staff(medical_controller.standings), name='medical_standings'),
]
