from django.urls import path
from api.controllers import coach_controller
from api.middleware.auth_middleware import is_coach

urlpatterns = [
    path('dashboard/', is_coach(coach_controller.dashboard), name='coach_dashboard'),
    path('squad/', is_coach(coach_controller.squad), name='coach_squad'),
    path('transfers/', is_coach(coach_controller.transfers), name='coach_transfers'),
    path('trainings/', is_coach(coach_controller.trainings), name='coach_trainings'),
    path('trainings/<str:training_id>/roster/', is_coach(coach_controller.training_roster), name='coach_training_roster'),
    path('medical-request/', is_coach(coach_controller.medical_request), name='coach_medical_request'),
]
