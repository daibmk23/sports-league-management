"""
User and Authentication Model
Handles user registration, login, and role-specific data creation.
"""
import uuid
import hashlib
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection


class UserModel:
    """Model for user operations."""
    
    @staticmethod
    def generate_id(prefix: str) -> str:
        """Generate a unique ID with given prefix."""
        return f"{prefix}{uuid.uuid4().hex[:8].upper()}"
    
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
        Register a new user with role-specific data.
        
        Rules:
        - player: Cannot select team or league (starts as free agent)
        - referee: Must select a league
        - coach: Must select a team (and team must not have a coach)
        - medical_staff: Must select a team (and team must not have medical staff)
        """
        role = data.get('role')
        email = data.get('email')
        password = data.get('password')
        user_name = data.get('user_name')
        
        # Check if email already exists
        existing = UserModel.get_user_by_email(email)
        if existing:
            return None, "Email already registered"
        
        # Validate role-specific requirements
        if role == 'referee':
            league_id = data.get('league_id')
            if not league_id:
                return None, "Referee must select a league"
            # Check league exists
            league = execute_query("SELECT * FROM league WHERE league_ID = %s", [league_id], fetch_one=True)
            if not league:
                return None, "League not found"
        
        elif role == 'coach':
            team_id = data.get('team_id')
            if not team_id:
                return None, "Coach must select a team"
            # Check team exists and has no coach
            team = execute_query("SELECT * FROM team WHERE team_ID = %s", [team_id], fetch_one=True)
            if not team:
                return None, "Team not found"
            existing_coach = execute_query("SELECT * FROM coach WHERE team_ID = %s", [team_id], fetch_one=True)
            if existing_coach:
                return None, "Team already has a coach"
        
        elif role == 'medical_staff':
            team_id = data.get('team_id')
            if not team_id:
                return None, "Medical staff must select a team"
            # Check team exists and has no medical staff
            team = execute_query("SELECT * FROM team WHERE team_ID = %s", [team_id], fetch_one=True)
            if not team:
                return None, "Team not found"
            existing_med = execute_query("SELECT * FROM medical_staff WHERE team_ID = %s", [team_id], fetch_one=True)
            if existing_med:
                return None, "Team already has medical staff"
        
        elif role == 'player':
            # Players cannot select team - they start as free agents
            if data.get('team_id'):
                return None, "Players cannot select a team during registration. They start as free agents."
        
        # Create user and role-specific record
        user_id = UserModel.generate_id('USR_')
        password_hash = UserModel.hash_password(password)
        
        with connection.cursor() as cursor:
            # Insert user
            cursor.execute("""
                INSERT INTO user (user_ID, email, password_hash, user_name, role)
                VALUES (%s, %s, %s, %s, %s)
            """, [user_id, email, password_hash, user_name, role])
            
            # Create role-specific record
            if role == 'player':
                player_id = UserModel.generate_id('PLY')
                cursor.execute("""
                    INSERT INTO player (player_ID, user_ID, team_ID, position, nationality, age, market_value)
                    VALUES (%s, %s, NULL, %s, %s, %s, %s)
                """, [
                    player_id, user_id,
                    data.get('position'),
                    data.get('nationality'),
                    data.get('age'),
                    data.get('market_value', 1000000.00)
                ])
            
            elif role == 'referee':
                referee_id = UserModel.generate_id('REF')
                cursor.execute("""
                    INSERT INTO referee (referee_ID, user_ID, league_ID, licence_no, years_of_experience)
                    VALUES (%s, %s, %s, %s, %s)
                """, [
                    referee_id, user_id, data.get('league_id'),
                    data.get('licence_no'),
                    data.get('years_of_experience', 0)
                ])
            
            elif role == 'coach':
                coach_id = UserModel.generate_id('COA')
                cursor.execute("""
                    INSERT INTO coach (coach_ID, user_ID, team_ID, years_of_experience)
                    VALUES (%s, %s, %s, %s)
                """, [
                    coach_id, user_id, data.get('team_id'),
                    data.get('years_of_experience', 0)
                ])
            
            elif role == 'medical_staff':
                med_id = UserModel.generate_id('MED')
                cursor.execute("""
                    INSERT INTO medical_staff (medical_staff_ID, user_ID, team_ID, specialization, years_of_experience)
                    VALUES (%s, %s, %s, %s, %s)
                """, [
                    med_id, user_id, data.get('team_id'),
                    data.get('specialization'),
                    data.get('years_of_experience', 0)
                ])
        
        return {'user_ID': user_id, 'role': role}, None
    
    @staticmethod
    def get_available_teams_for_registration():
        """Get teams that need coach or medical staff."""
        # Teams without coach
        teams_need_coach = execute_query("""
            SELECT t.team_ID, t.name, t.league_ID, l.name as league_name, 'coach' as needed_role
            FROM team t
            JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN coach c ON t.team_ID = c.team_ID
            WHERE c.coach_ID IS NULL
        """)
        
        # Teams without medical staff
        teams_need_medical = execute_query("""
            SELECT t.team_ID, t.name, t.league_ID, l.name as league_name, 'medical_staff' as needed_role
            FROM team t
            JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN medical_staff m ON t.team_ID = m.team_ID
            WHERE m.medical_staff_ID IS NULL
        """)
        
        return {
            'teams_need_coach': teams_need_coach,
            'teams_need_medical': teams_need_medical
        }
    
    @staticmethod
    def get_available_leagues_for_registration():
        """Get all leagues for referee registration."""
        return execute_query("SELECT league_ID, name, country FROM league ORDER BY name")
