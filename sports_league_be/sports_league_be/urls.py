"""
URL configuration for sports_league_be project.
"""
from django.urls import path, include

urlpatterns = [
    path('api/', include('api.urls')),
]
