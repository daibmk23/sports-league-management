"""
Models package initialization.
Exports all model classes for easy import.
"""

from .db_utils import execute_query, execute_insert, execute_many
from .base_model import BaseModel
from .user_model import UserModel
from .admin_model import AdminModel
from .coach_model import CoachModel
from .player_model import PlayerModel
from .referee_model import RefereeModel
from .medical_model import MedicalModel

__all__ = [
    'execute_query',
    'execute_insert',
    'execute_many',
    'BaseModel',
    'UserModel',
    'AdminModel',
    'CoachModel',
    'PlayerModel',
    'RefereeModel',
    'MedicalModel',
]
