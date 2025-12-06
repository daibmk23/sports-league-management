from django.apps import AppConfig
import sys
import os

class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        """
        Run schema initialization on startup.
        """
        if 'runserver' in sys.argv:
             from api.utils.db_utils import run_init_sql
             try:
                 print("Applying Database Schema...")
                 run_init_sql()
                 print("Database Schema Applied.")
             except Exception as e:
                 print(f"Database Schema Error (might be connection issue if db not ready): {e}")
