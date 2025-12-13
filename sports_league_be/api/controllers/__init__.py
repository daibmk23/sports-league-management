"""
Controllers package initialization.
"""

from . import auth_controller
from . import admin_controller
from . import coach_controller
from . import player_controller
from . import referee_controller
from . import medical_controller

__all__ = [
    'auth_controller',
    'admin_controller',
    'coach_controller',
    'player_controller',
    'referee_controller',
    'medical_controller',
]
