from api.utils.db_utils import execute_query
from django.contrib.auth.hashers import make_password, check_password
from django.db import connection
import random
import string


class UserModel:
    """
    User Model utilizing RAW SQL for the new schema.
    Uses 'user' table with role column and role-specific tables.
    Schema notes:
      - user: user_ID (PK), user_name, password, email, role, is_deleted
      - player: user_ID (PK/FK), position, height, weight, age, nationality, market_value, overall_rating
      - coach: user_ID (PK/FK), preferred_formation, win_rate, team_ID
      - referee: user_ID (PK/FK), licence_no, managed_matches, years_of_experience, league_ID
      - medical_staff: user_ID (PK/FK), years_of_experience, specialization, team_ID
      - admin: user_ID (PK/FK), phone_number
    """
    
    @staticmethod
    def create_user(user_name, email, password, role, extra_data=None, user_id=None):
        """
        Creates a user in the 'user' table and the corresponding role table.
        Uses a transaction to ensure integrity.
        """
        extra_data = extra_data or {}
        user_id = user_id or UserModel.generate_id()
        
        if UserModel.is_user_id_taken(user_id):
            raise ValueError("User ID already exists")
        
        # Check if username is taken
        if UserModel.is_username_taken(user_name):
            raise ValueError("Username already exists")
        
        # Check if email is taken
        if UserModel.is_email_taken(email):
            raise ValueError("Email already exists")
        
        # Hash the password
        hashed_password = make_password(password)
        
        # Validate role
        valid_roles = ['admin', 'player', 'coach', 'referee', 'medical_staff']
        if role not in valid_roles:
            raise ValueError(f"Invalid role: {role}")
        
        with connection.cursor() as cursor:
            try:
                # 1. Insert into 'user' table
                cursor.execute(
                    """INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) 
                       VALUES (%s, %s, %s, %s, %s, %s)""",
                    [user_id, user_name, hashed_password, email, role, False]
                )
                
                # 2. Insert into role-specific table
                if role == 'player':
                    position = extra_data.get('position', 'Forward') or 'Forward'
                    nationality = extra_data.get('nationality', 'Unknown') or 'Unknown'
                    height = int(extra_data.get('height')) if extra_data.get('height') else None
                    weight = int(extra_data.get('weight')) if extra_data.get('weight') else None
                    age = int(extra_data.get('age', 20) or 20)
                    market_value = float(extra_data.get('market_value', 100000) or 100000)
                    
                    cursor.execute(
                        """INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) 
                           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
                        [user_id, position, height, weight, age, nationality, market_value, 50.00]
                    )
                    
                    # Auto-add player to market with their asking price
                    listing_id = UserModel.generate_id()
                    cursor.execute(
                        """INSERT INTO market_listing (listing_ID, player_ID, asking_price, listed_date, is_active)
                           VALUES (%s, %s, %s, CURDATE(), TRUE)""",
                        [listing_id, user_id, market_value]
                    )
                    
                elif role == 'admin':
                    phone_number = extra_data.get('phone_number')
                    cursor.execute(
                        "INSERT INTO admin (user_ID, phone_number) VALUES (%s, %s)",
                        [user_id, phone_number]
                    )
                    
                elif role == 'coach':
                    team_id = extra_data.get('team_id')
                    if not team_id:
                        raise ValueError("team_id is required for coach registration")
                    
                    # Check if team already has a coach
                    existing_coach = execute_query(
                        "SELECT user_ID FROM coach WHERE team_ID = %s", [team_id]
                    )
                    if existing_coach:
                        raise ValueError("This team already has a coach")
                    
                    preferred_formation = extra_data.get('preferred_formation', '4-3-3')
                    cursor.execute(
                        """INSERT INTO coach (user_ID, preferred_formation, win_rate, team_ID) 
                           VALUES (%s, %s, %s, %s)""",
                        [user_id, preferred_formation, 0.00, team_id]
                    )
                    
                elif role == 'referee':
                    league_id = extra_data.get('league_id')
                    if not league_id:
                        raise ValueError("league_id is required for referee registration")
                    
                    licence_no = extra_data.get('licence_no', f"LIC-{user_id}")
                    years_of_experience = int(extra_data.get('years_of_experience', 0) or 0)
                    cursor.execute(
                        """INSERT INTO referee (user_ID, licence_no, managed_matches, years_of_experience, league_ID) 
                           VALUES (%s, %s, %s, %s, %s)""",
                        [user_id, licence_no, 0, years_of_experience, league_id]
                    )
                    
                elif role == 'medical_staff':
                    team_id = extra_data.get('team_id')
                    if not team_id:
                        raise ValueError("team_id is required for medical staff registration")
                    
                    # Check if team already has medical staff
                    existing_staff = execute_query(
                        "SELECT user_ID FROM medical_staff WHERE team_ID = %s", [team_id]
                    )
                    if existing_staff:
                        raise ValueError("This team already has medical staff")
                    
                    years_of_experience = int(extra_data.get('years_of_experience', 0) or 0)
                    specialization = extra_data.get('specialization')
                    cursor.execute(
                        """INSERT INTO medical_staff (user_ID, years_of_experience, specialization, team_ID) 
                           VALUES (%s, %s, %s, %s)""",
                        [user_id, years_of_experience, specialization, team_id]
                    )
                
                return user_id
            except Exception as e:
                print(f"Error creating user: {e}")
                raise e

    @staticmethod
    def get_user_by_id(user_id):
        query = "SELECT * FROM user WHERE user_ID = %s AND is_deleted = FALSE"
        results = execute_query(query, [user_id])
        if results:
            return results[0]
        return None

    @staticmethod
    def get_user_by_username(user_name):
        query = "SELECT * FROM user WHERE user_name = %s AND is_deleted = FALSE"
        results = execute_query(query, [user_name])
        if results:
            return results[0]
        return None

    @staticmethod
    def get_user_by_email(email):
        query = "SELECT * FROM user WHERE email = %s AND is_deleted = FALSE"
        results = execute_query(query, [email])
        if results:
            return results[0]
        return None

    @staticmethod
    def soft_delete(user_id):
        """Soft delete a user by setting is_deleted to TRUE."""
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE user SET is_deleted = TRUE WHERE user_ID = %s AND is_deleted = FALSE",
                [user_id]
            )
            return cursor.rowcount > 0

    @staticmethod
    def is_user_id_taken(user_id):
        """Check if a given user_ID exists."""
        res = execute_query("SELECT user_ID FROM user WHERE user_ID = %s", [user_id])
        return bool(res)

    @staticmethod
    def is_username_taken(user_name):
        """Check if a given user_name exists."""
        res = execute_query("SELECT user_ID FROM user WHERE user_name = %s", [user_name])
        return bool(res)

    @staticmethod
    def is_email_taken(email):
        """Check if a given email exists."""
        res = execute_query("SELECT user_ID FROM user WHERE email = %s", [email])
        return bool(res)

    @staticmethod
    def check_password(plain_password, hashed_password):
        return check_password(plain_password, hashed_password) or plain_password == hashed_password

    @staticmethod
    def generate_id(length=8):
        """Generate a unique user_ID."""
        while True:
            candidate = ''.join(random.choices(string.digits, k=length))
            if not UserModel.is_user_id_taken(candidate):
                return candidate

    @staticmethod
    def get_all_teams():
        """Get all teams with info about whether they have coach/medical_staff."""
        sql = """
        SELECT 
            t.team_ID as team_id,
            t.name,
            t.league_ID as league_id,
            l.name as league_name,
            CASE WHEN c.user_ID IS NOT NULL THEN 1 ELSE 0 END as has_coach,
            CASE WHEN ms.user_ID IS NOT NULL THEN 1 ELSE 0 END as has_medical_staff
        FROM team t
        JOIN league l ON t.league_ID = l.league_ID
        LEFT JOIN coach c ON t.team_ID = c.team_ID
        LEFT JOIN medical_staff ms ON t.team_ID = ms.team_ID
        ORDER BY t.name
        """
        return execute_query(sql)

    @staticmethod
    def get_leagues():
        """Get all leagues for referee registration."""
        sql = "SELECT league_ID as league_id, name, country, season FROM league ORDER BY name"
        return execute_query(sql)

    @staticmethod
    def get_role_specific_data(user_id, role):
        """Get additional data from role-specific table."""
        if role == 'player':
            sql = """
            SELECT p.*, pc.team_ID, t.name as team_name
            FROM player p
            LEFT JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
            LEFT JOIN team t ON pc.team_ID = t.team_ID
            WHERE p.user_ID = %s
            """
        elif role == 'coach':
            sql = """
            SELECT c.*, t.name as team_name
            FROM coach c
            JOIN team t ON c.team_ID = t.team_ID
            WHERE c.user_ID = %s
            """
        elif role == 'referee':
            sql = """
            SELECT r.*, l.name as league_name
            FROM referee r
            JOIN league l ON r.league_ID = l.league_ID
            WHERE r.user_ID = %s
            """
        elif role == 'medical_staff':
            sql = """
            SELECT ms.*, t.name as team_name
            FROM medical_staff ms
            JOIN team t ON ms.team_ID = t.team_ID
            WHERE ms.user_ID = %s
            """
        elif role == 'admin':
            sql = "SELECT * FROM admin WHERE user_ID = %s"
        else:
            return None
        
        results = execute_query(sql, [user_id])
        return results[0] if results else None
