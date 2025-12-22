"""
User and Authentication Model
Handles user registration, login, and role-specific data creation.
"""
import uuid
import hashlib
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection, transaction


class UserModel:
    """Model for user operations."""
    
    @staticmethod
    def generate_id(prefix: str) -> str:
        """Generate a unique ID with given prefix."""
        return f"{prefix}{uuid.uuid4().hex[:8].upper()}"
    
    @staticmethod
    def get_next_user_id(role: str) -> str:
        """
        Generate the next sequential user ID (role-aware) using id_sequences table.
        Format examples:
        - coach -> USR_COA001
        - player -> USR_PLY001
        - referee -> USR_REF001
        - medical_staff -> USR_MED001
        """
        role_prefix_map = {
            'coach': 'USR_COA',
            'player': 'USR_PLY',
            'referee': 'USR_REF',
            'medical_staff': 'USR_MED',
            'admin': 'USR_ADM',
        }
        prefix = role_prefix_map.get(role or '')
        if not prefix:
            raise ValueError("Role is required for ID generation")
        sequence_name = f"user_{role}"
        prefix_len = len(prefix)
        next_val = None
        candidate = None

        with transaction.atomic():
            with connection.cursor() as cursor:
                # Lock sequence row if exists
                cursor.execute(
                    "SELECT next_val FROM id_sequences WHERE name = %s FOR UPDATE",
                    [sequence_name]
                )
                row = cursor.fetchone()

                if row is None:
                    # Initialize sequence based on current max in user table for this prefix
                    cursor.execute(
                        f"SELECT MAX(CAST(SUBSTRING(user_ID, %s) AS UNSIGNED)) FROM user WHERE user_ID LIKE %s",
                        [prefix_len + 1, f"{prefix}%"]
                    )
                    max_existing = cursor.fetchone()[0] or 0
                    next_val = max_existing + 1
                    cursor.execute(
                        "INSERT INTO id_sequences (name, next_val) VALUES (%s, %s)",
                        [sequence_name, next_val]
                    )
                else:
                    next_val = row[0]

                # Find the next unused ID to avoid collisions with existing rows
                while True:
                    candidate = f"{prefix}{next_val:03d}"
                    cursor.execute(
                        "SELECT 1 FROM user WHERE user_ID = %s FOR UPDATE",
                        [candidate]
                    )
                    exists = cursor.fetchone()
                    if not exists:
                        # Reserve next number
                        cursor.execute(
                            "UPDATE id_sequences SET next_val = %s WHERE name = %s",
                            [next_val + 1, sequence_name]
                        )
                        break
                    next_val += 1

        return candidate
    
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash password (simple for demo - use bcrypt in production)."""
        # For demo purposes, store plain text. In production use bcrypt.
        return password
    
    @staticmethod
    def verify_password(password: str, hashed: str) -> bool:
        """Verify password against hash."""
        return password == hashed
    
    @staticmethod
    def get_user_by_email(email: str):
        """Get user by email."""
        sql = "SELECT * FROM user WHERE email = %s"
        return execute_query(sql, [email], fetch_one=True)
    
    @staticmethod
    def get_user_by_id(user_id: str):
        """Get user by ID."""
        sql = "SELECT * FROM user WHERE user_ID = %s"
        return execute_query(sql, [user_id], fetch_one=True)
    
    @staticmethod
    def login(email: str, password: str):
        """
        Authenticate user and return user data with role-specific info.
        """
        user = UserModel.get_user_by_email(email)
        if not user:
            return None, "User not found"
        
        if not UserModel.verify_password(password, user['password_hash']):
            return None, "Invalid password"
        
        # Get role-specific data
        role_data = UserModel.get_role_data(user['user_ID'], user['role'])
        
        return {
            'user_ID': user['user_ID'],
            'email': user['email'],
            'user_name': user['user_name'],
            'role': user['role'],
            'role_data': role_data
        }, None
    
    @staticmethod
    def login_by_user_id(user_id: str, password: str):
        """
        Authenticate user by user_ID and return user data with role-specific info.
        """
        user = UserModel.get_user_by_id(user_id)
        if not user:
            return None, "User not found"
        
        if not UserModel.verify_password(password, user['password_hash']):
            return None, "Invalid password"
        
        # Get role-specific data
        role_data = UserModel.get_role_data(user['user_ID'], user['role'])
        
        return {
            'user_ID': user['user_ID'],
            'email': user['email'],
            'user_name': user['user_name'],
            'role': user['role'],
            'role_data': role_data
        }, None
    
    @staticmethod
    def get_role_data(user_id: str, role: str):
        """Get role-specific data for a user."""
        if role == 'admin':
            return {}
        
        elif role == 'player':
            sql = """
                SELECT p.*, t.name as team_name, t.league_ID,
                       l.name as league_name
                FROM player p
                LEFT JOIN team t ON p.team_ID = t.team_ID
                LEFT JOIN league l ON t.league_ID = l.league_ID
                WHERE p.user_ID = %s
            """
            return execute_query(sql, [user_id], fetch_one=True) or {}
        
        elif role == 'coach':
            sql = """
                SELECT c.*, t.name as team_name, t.team_ID, t.league_ID,
                       l.name as league_name
                FROM coach c
                JOIN team t ON c.team_ID = t.team_ID
                JOIN league l ON t.league_ID = l.league_ID
                WHERE c.user_ID = %s
            """
            return execute_query(sql, [user_id], fetch_one=True) or {}
        
        elif role == 'referee':
            sql = """
                SELECT r.*, l.name as league_name
                FROM referee r
                JOIN league l ON r.league_ID = l.league_ID
                WHERE r.user_ID = %s
            """
            return execute_query(sql, [user_id], fetch_one=True) or {}
        
        elif role == 'medical_staff':
            sql = """
                SELECT m.*, t.name as team_name, t.team_ID, t.league_ID,
                       l.name as league_name
                FROM medical_staff m
                JOIN team t ON m.team_ID = t.team_ID
                JOIN league l ON t.league_ID = l.league_ID
                WHERE m.user_ID = %s
            """
            return execute_query(sql, [user_id], fetch_one=True) or {}
        
        return {}
    
    @staticmethod
    def register(data: dict):
        """
        Register a new user with role-specific data inside a transaction.
        Enforces:
        - Unique user_id and email
        - Role eligibility constraints at the DB level
        - Player starts as free agent (team_ID NULL)
        - Coach/medical: team must exist and not already have that role
        - Referee: league must exist
        """
        allowed_roles = ['player', 'coach', 'referee', 'medical_staff']
        role = data.get('role')
        if role not in allowed_roles:
            return None, "Invalid role or admin registration not allowed", 400
        
        email = data.get('email')
        password = data.get('password')
        user_name = data.get('user_name')
        user_id = data.get('user_id') or data.get('user_ID') or UserModel.get_next_user_id(role)
        
        if not email or not password or not user_name:
            return None, "Missing required fields", 400
        
        with transaction.atomic():
            with connection.cursor() as cursor:
                # Ensure user_id is unused
                cursor.execute(
                    "SELECT 1 FROM user WHERE user_ID = %s FOR UPDATE",
                    [user_id]
                )
                if cursor.fetchone():
                    return None, "User ID already exists", 409
                
                # Ensure email is unused
                cursor.execute(
                    "SELECT 1 FROM user WHERE email = %s FOR UPDATE",
                    [email]
                )
                if cursor.fetchone():
                    return None, "Email already registered", 409
                
                team_id = data.get('team_id')
                league_id = data.get('league_id')
                
                if role == 'coach':
                    if not team_id:
                        return None, "Coach must select a team", 400
                    if not league_id:
                        return None, "Coach must select a league", 400
                    cursor.execute("SELECT team_ID, league_ID FROM team WHERE team_ID = %s FOR UPDATE", [team_id])
                    if cursor.fetchone() is None:
                        return None, "Team not found", 404
                    cursor.execute("SELECT league_ID FROM team WHERE team_ID = %s", [team_id])
                    team_row = cursor.fetchone()
                    if team_row and team_row[0] != league_id:
                        return None, "Selected team does not belong to chosen league", 400
                    cursor.execute("SELECT 1 FROM coach WHERE team_ID = %s FOR UPDATE", [team_id])
                    if cursor.fetchone():
                        return None, "Team already has a coach", 409
                
                elif role == 'medical_staff':
                    if not team_id:
                        return None, "Medical staff must select a team", 400
                    if not league_id:
                        return None, "Medical staff must select a league", 400
                    cursor.execute("SELECT team_ID, league_ID FROM team WHERE team_ID = %s FOR UPDATE", [team_id])
                    if cursor.fetchone() is None:
                        return None, "Team not found", 404
                    cursor.execute("SELECT league_ID FROM team WHERE team_ID = %s", [team_id])
                    team_row = cursor.fetchone()
                    if team_row and team_row[0] != league_id:
                        return None, "Selected team does not belong to chosen league", 400
                    cursor.execute("SELECT 1 FROM medical_staff WHERE team_ID = %s FOR UPDATE", [team_id])
                    if cursor.fetchone():
                        return None, "Team already has medical staff", 409
                
                elif role == 'referee':
                    if not league_id:
                        return None, "Referee must select a league", 400
                    cursor.execute("SELECT league_ID FROM league WHERE league_ID = %s FOR UPDATE", [league_id])
                    if cursor.fetchone() is None:
                        return None, "League not found", 404
                
                elif role == 'player':
                    # Players must be free agents; preferred league is optional
                    team_id = None
                    if league_id:
                        cursor.execute("SELECT league_ID FROM league WHERE league_ID = %s FOR UPDATE", [league_id])
                        if cursor.fetchone() is None:
                            return None, "League not found", 404
                    else:
                        league_id = None
                
                password_hash = UserModel.hash_password(password)
                
                cursor.execute("""
                    INSERT INTO user (user_ID, email, password_hash, user_name, role)
                    VALUES (%s, %s, %s, %s, %s)
                """, [user_id, email, password_hash, user_name, role])
                
                if role == 'player':
                    player_id = UserModel.generate_id('PLY')
                    market_value = data.get('market_value', 1000000.00)
                    cursor.execute("""
                        INSERT INTO player (player_ID, user_ID, team_ID, position, nationality, age, market_value, preferred_league_ID)
                        VALUES (%s, %s, NULL, %s, %s, %s, %s, %s)
                    """, [
                        player_id, user_id,
                        data.get('position'),
                        data.get('nationality'),
                        data.get('age'),
                        market_value,
                        league_id
                    ])
                    
                    # Auto-list player on market as free agent
                    sys_date = BaseModel.get_system_date()
                    listing_id = UserModel.generate_id('LST')
                    cursor.execute("""
                        INSERT INTO market_listing (listing_ID, player_ID, listing_type, asking_price, 
                                                   is_active, listed_day, listed_month, listed_year)
                        VALUES (%s, %s, 'free_agent', %s, TRUE, %s, %s, %s)
                    """, [listing_id, player_id, market_value, sys_date['day'], sys_date['month'], sys_date['year']])
                
                elif role == 'referee':
                    referee_id = UserModel.generate_id('REF')
                    cursor.execute("""
                        INSERT INTO referee (referee_ID, user_ID, league_ID, licence_no, years_of_experience)
                        VALUES (%s, %s, %s, %s, %s)
                    """, [
                        referee_id, user_id, league_id,
                        data.get('licence_no'),
                        data.get('years_of_experience', 0)
                    ])
                
                elif role == 'coach':
                    coach_id = UserModel.generate_id('COA')
                    cursor.execute("""
                        INSERT INTO coach (coach_ID, user_ID, team_ID, years_of_experience)
                        VALUES (%s, %s, %s, %s)
                    """, [
                        coach_id, user_id, team_id,
                        data.get('years_of_experience', 0)
                    ])
                
                elif role == 'medical_staff':
                    med_id = UserModel.generate_id('MED')
                    cursor.execute("""
                        INSERT INTO medical_staff (medical_staff_ID, user_ID, team_ID, specialization, years_of_experience)
                        VALUES (%s, %s, %s, %s, %s)
                    """, [
                        med_id, user_id, team_id,
                        data.get('specialization'),
                        data.get('years_of_experience', 0)
                    ])
        
        return {
            'user_ID': user_id,
            'email': email,
            'user_name': user_name,
            'role': role,
            'team_id': team_id,
            'league_id': league_id
        }, None, 201
    
    @staticmethod
    def get_available_teams_for_registration(league_id: str = None):
        """Get teams that need coach or medical staff. If league_id provided, filter by league."""
        league_filter = ""
        params = []
        if league_id:
            league_filter = " AND t.league_ID = %s"
            params.append(league_id)
        
        teams_need_coach = execute_query(f"""
            SELECT t.team_ID, t.name, t.league_ID, l.name as league_name, 'coach' as needed_role
            FROM team t
            JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN coach c ON t.team_ID = c.team_ID
            WHERE c.coach_ID IS NULL {league_filter}
        """, params if league_id else None)
        
        teams_need_medical = execute_query(f"""
            SELECT t.team_ID, t.name, t.league_ID, l.name as league_name, 'medical_staff' as needed_role
            FROM team t
            JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN medical_staff m ON t.team_ID = m.team_ID
            WHERE m.medical_staff_ID IS NULL {league_filter}
        """, params if league_id else None)
        
        return {
            'teams_need_coach': teams_need_coach,
            'teams_need_medical': teams_need_medical
        }
    
    @staticmethod
    def get_available_leagues_for_registration():
        """Get all leagues for referee registration."""
        return execute_query("SELECT league_ID, name, country FROM league ORDER BY name")
