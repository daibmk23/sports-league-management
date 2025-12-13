from django.urls import path, include

urlpatterns = [
    path('auth/', include('api.routes.auth_routes')),
    path('admin/', include('api.routes.admin_routes')),
    path('coach/', include('api.routes.coach_routes')),
    path('player/', include('api.routes.player_routes')),
    path('referee/', include('api.routes.referee_routes')),
    path('medical/', include('api.routes.medical_routes')),
]
