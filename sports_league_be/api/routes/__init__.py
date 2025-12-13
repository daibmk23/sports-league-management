"""
Routes package initialization.
"""

from . import auth_routes
from . import admin_routes
from . import coach_routes
from . import player_routes
from . import referee_routes
from . import medical_routes

__all__ = [
    'auth_routes',
    'admin_routes',
    'coach_routes',
    'player_routes',
    'referee_routes',
    'medical_routes',
]
