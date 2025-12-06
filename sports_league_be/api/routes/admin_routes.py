from django.urls import path
from api.controllers import admin_controller
from api.middleware.auth_middleware import is_admin

urlpatterns = [
    # Apply is_admin wrapper to the controller view
    path('dashboard/', is_admin(admin_controller.dashboard), name='admin_dashboard'),
]
