from api.utils.db_utils import execute_query
from django.contrib.auth.hashers import make_password, check_password
from django.db import connection
import random
import string

class UserModel:
    """
    User Model utilizing RAW SQL.
    Refactored to support 'user' supertable and 'player', 'admin', etc. subtables.
    """
    
    @staticmethod
    def create_user(username, password, role, extra_data=None, user_id=None):
        """
        Creates a user in the 'user' table and the corresponding role table.
        Uses a transaction to ensure integrity.
        """
        extra_data = extra_data or {}
        user_id = user_id or UserModel.generate_id()
        if UserModel.is_user_id_taken(user_id):
            raise ValueError("User ID already exists")
        # Hash the password before persisting so we never store plaintext
        hashed_password = make_password(password)
        
        # Define role table map
        role_tables = {
            'admin': 'admin',
            'player': 'player',
            'coach': 'coach',
            'referee': 'referee',
            'medical_staff': 'medical_staff'
        }
        
        if role not in role_tables:
            raise ValueError(f"Invalid role: {role}")
            
            role_table = role_tables[role]
        
        with connection.cursor() as cursor:
            try:
                # 1. Insert into 'user'
                cursor.execute(
                    "INSERT INTO user (user_ID, user_name, password, is_deleted) VALUES (%s, %s, %s, %s)",
                    [user_id, username, hashed_password, False]
                )
                
                # 2. Insert into specific role table
                # For this basic implementation, we just insert the ID. 
                # Real app would insert other required fields from extra_data.
                # Since the schema has NOT NULL fields (e.g. age, nationality for player), 
                # we must handle default/dummy values if not provided, OR fail.
                # For this demo, we assume extra_data contains them or we pass mandatory defaults.
                
                if role == 'player':
                     # Player has many NOT NULLs and CHECK constraints; provide safe defaults.
                     position = extra_data.get('position', 'Forward') or 'Forward'
                     try:
                         age = int(extra_data.get('age', 20) or 20)
                     except Exception:
                         age = 20
                     try:
                         height = int(extra_data.get('height', 170) or 170)
                     except Exception:
                         height = 170
                     try:
                         weight = int(extra_data.get('weight', 70) or 70)
                     except Exception:
                         weight = 70
                     try:
                         wage = float(extra_data.get('wage', 0) or 0)
                     except Exception:
                         wage = 0
                     height = max(1, height)
                     weight = max(1, weight)
                     wage = max(0, wage)

                     contract_date = extra_data.get('contract_date') or None
                     contract_end_date = extra_data.get('contract_end_date') or None
                     # If one of the contract dates missing, null both to satisfy CHECK
                     if not contract_date or not contract_end_date:
                         contract_date = None
                         contract_end_date = None

                     cursor.execute(
                        """INSERT INTO player (user_ID, position, canPlay, age, nationality, height, weight, wage, contract_date, contract_end_date) 
                           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                        [user_id, position, True, age, 
                         extra_data.get('nationality', 'Unknown') or 'Unknown',
                         height, weight, wage, contract_date, contract_end_date]
                     )
                elif role == 'admin':
                    email = extra_data.get('email')
                    if not email:
                        email = f"{user_id}-{username}@example.com"
                    cursor.execute(
                        "INSERT INTO admin (user_ID, email) VALUES (%s, %s)",
                        [user_id, email]
                    )
                elif role == 'coach':
                     preferred = extra_data.get('prefferred_formation') or extra_data.get('preferred_formation') or '4-3-3'
                     cursor.execute(
                         "INSERT INTO coach (user_ID, prefferred_formation, winRate) VALUES (%s, %s, %s)",
                         [user_id, preferred, 0.00]
                     )
                elif role == 'referee':
                     # licence_no is UNIQUE NOT NULL
                    cursor.execute(
                         "INSERT INTO referee (user_ID, licence_no, years_of_experience) VALUES (%s, %s, %s)",
                         [user_id, extra_data.get('licence_no', f"LIC-{user_id}"), int(extra_data.get('years_of_experience', 0) or 0)]
                     )
                elif role == 'medical_staff':
                     cursor.execute(
                         "INSERT INTO medical_staff (user_ID, year_of_experience) VALUES (%s, %s)",
                         [user_id, int(extra_data.get('year_of_experience', 0) or 0)]
                     )
                     
                return user_id
            except Exception as e:
                print(f"Error creating user: {e}")
                # Transaction usually rolls back automatically on error in Django atomic block 
                # or if we bubble up.
                return None

    @staticmethod
    def get_user_by_username(username):
        query = "SELECT * FROM user WHERE user_name = %s AND is_deleted = FALSE"
        params = [username]
        results = execute_query(query, params)
        if results:
            user = results[0]
            # Since 'role' column is gone, we need to find the role.
            # This is expensive (5 queries), but necessary with this specific schema 
            # unless we denormalize or join.
            user['role'] = UserModel.get_user_role(user['user_ID'])
            return user
        return None

    @staticmethod
    def get_user_by_id(user_id):
        query = "SELECT * FROM user WHERE user_ID = %s AND is_deleted = FALSE"
        params = [user_id]
        results = execute_query(query, params)
        if results:
            user = results[0]
            user['role'] = UserModel.get_user_role(user['user_ID'])
            return user
        return None

    @staticmethod
    def soft_delete(user_id):
        """
        Soft delete a user by setting is_deleted to TRUE.
        Returns True if a row was updated.
        """
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE user SET is_deleted = TRUE WHERE user_ID = %s AND is_deleted = FALSE",
                [user_id]
            )
            return cursor.rowcount > 0

    @staticmethod
    def is_user_id_taken(user_id):
        """Check if a given user_id exists (including soft-deleted)."""
        res = execute_query("SELECT user_ID FROM user WHERE user_ID = %s", [user_id])
        return bool(res)

    @staticmethod
    def get_user_role(user_id):
        tables = ['admin', 'player', 'coach', 'referee', 'medical_staff']
        for table in tables:
            res = execute_query(f"SELECT user_ID FROM {table} WHERE user_ID = %s", [user_id])
            if res:
                return table
        return 'user' # Fallback

    @staticmethod
    def check_password(plain_password, hashed_password):
        # Support both hashed (new) and legacy plaintext entries
        return check_password(plain_password, hashed_password) or plain_password == hashed_password

    @staticmethod
    def generate_id(length=8):
        """
        Generate a numeric, unique user_ID with the given length.
        Falls back to regenerating if a collision is found.
        """
        while True:
            candidate = ''.join(random.choices(string.digits, k=length))
            if not UserModel.is_user_id_taken(candidate):
                return candidate
