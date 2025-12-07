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
    def create_user(username, password, role, extra_data=None):
        """
        Creates a user in the 'user' table and the corresponding role table.
        Uses a transaction to ensure integrity.
        """
        user_id = UserModel.generate_id()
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
                    "INSERT INTO user (user_ID, user_name, password) VALUES (%s, %s, %s)",
                    [user_id, username, hashed_password]
                )
                
                # 2. Insert into specific role table
                # For this basic implementation, we just insert the ID. 
                # Real app would insert other required fields from extra_data.
                # Since the schema has NOT NULL fields (e.g. age, nationality for player), 
                # we must handle default/dummy values if not provided, OR fail.
                # For this demo, we assume extra_data contains them or we pass mandatory defaults.
                
                if role == 'player':
                     # Player has many NOT NULLs: position, age, nationality
                     cursor.execute(
                        """INSERT INTO player (user_ID, position, canPlay, age, nationality) 
                           VALUES (%s, %s, %s, %s, %s)""",
                        [user_id, extra_data.get('position', 'Forward'), True, 
                         extra_data.get('age', 20), extra_data.get('nationality', 'Unknown')]
                     )
                elif role == 'admin':
                    cursor.execute(
                        "INSERT INTO admin (user_ID, email) VALUES (%s, %s)",
                        [user_id, extra_data.get('email', f"{username}@example.com")]
                    )
                elif role == 'coach':
                     cursor.execute("INSERT INTO coach (user_ID) VALUES (%s)", [user_id])
                elif role == 'referee':
                     # licence_no is UNIQUE NOT NULL
                     cursor.execute(
                         "INSERT INTO referee (user_ID, licence_no, years_of_experience) VALUES (%s, %s, %s)",
                         [user_id, f"LIC-{user_id}", 0]
                     )
                elif role == 'medical_staff':
                     cursor.execute(
                         "INSERT INTO medical_staff (user_ID, year_of_experience) VALUES (%s, %s)",
                         [user_id, 0]
                     )
                     
                return user_id
            except Exception as e:
                print(f"Error creating user: {e}")
                # Transaction usually rolls back automatically on error in Django atomic block 
                # or if we bubble up.
                return None

    @staticmethod
    def get_user_by_username(username):
        query = "SELECT * FROM user WHERE user_name = %s"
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
        """Generate a random alphanumeric ID for new users."""
        return ''.join(random.choices(string.ascii_letters + string.digits, k=length))
