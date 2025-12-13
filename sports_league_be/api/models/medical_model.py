"""
Medical Staff Model
Handles all medical operations: injury management, approval requests.
"""
import uuid
from datetime import date
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection


class MedicalModel(BaseModel):
    """Model for medical staff operations."""
    
    @staticmethod
    def get_medical_by_user_id(user_id: str):
        """Get medical staff details by user ID."""
        return execute_query("""
            SELECT ms.*, u.user_name, u.email,
                   t.name as team_name, t.team_ID, t.league_ID,
                   l.name as league_name
            FROM medical_staff ms
            JOIN user u ON ms.user_ID = u.user_ID
            JOIN team t ON ms.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            WHERE ms.user_ID = %s
        """, [user_id], fetch_one=True)
    
    # =====================================================
    # INJURY MANAGEMENT
    # =====================================================
    
    @staticmethod
    def get_team_players(user_id: str):
        """Get all players in the team with their health status."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        return execute_query("""
            SELECT p.*, u.user_name, u.email
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.team_ID = %s
            ORDER BY p.is_injured DESC, u.user_name
        """, [medical['team_ID']]), None
    
    @staticmethod
    def get_injured_players(user_id: str):
        """Get all injured players in the team."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        return execute_query("""
            SELECT p.*, u.user_name,
                   (SELECT COUNT(*) FROM medical_approval_request mar
                    WHERE mar.player_ID = p.player_ID AND mar.status = 'pending') as pending_requests
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.team_ID = %s AND p.is_injured = TRUE
            ORDER BY p.injury_recovery_year, p.injury_recovery_month, p.injury_recovery_day
        """, [medical['team_ID']]), None
    
    @staticmethod
    def update_injury(user_id: str, player_id: str, injury_type: str = None,
                     recovery_day: int = None, recovery_month: int = None, recovery_year: int = None):
        """Update injury details for a player."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Check player is in team
        player = execute_query("""
            SELECT * FROM player WHERE player_ID = %s AND team_ID = %s
        """, [player_id, medical['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        if not player['is_injured']:
            return None, "Player is not injured"
        
        # Validate recovery date is in future
        if recovery_day and recovery_month and recovery_year:
            sys_date = MedicalModel.get_system_date()
            recovery_date = date(recovery_year, recovery_month, recovery_day)
            current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
            
            if recovery_date < current_date:
                return None, "Recovery date must be today or in the future"
        
        with connection.cursor() as cursor:
            updates = []
            params = []
            
            if injury_type is not None:
                updates.append("injury_description = %s")
                params.append(injury_type)
            
            if recovery_day is not None:
                updates.append("injury_recovery_day = %s")
                params.append(recovery_day)
            
            if recovery_month is not None:
                updates.append("injury_recovery_month = %s")
                params.append(recovery_month)
            
            if recovery_year is not None:
                updates.append("injury_recovery_year = %s")
                params.append(recovery_year)
            
            if updates:
                params.append(player_id)
                cursor.execute(f"""
                    UPDATE player SET {', '.join(updates)} WHERE player_ID = %s
                """, params)
        
        return {'success': True}, None
    
    @staticmethod
    def clear_injury(user_id: str, player_id: str):
        """Clear injury status for a player (mark as recovered)."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        player = execute_query("""
            SELECT * FROM player WHERE player_ID = %s AND team_ID = %s
        """, [player_id, medical['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        if not player['is_injured']:
            return None, "Player is not injured"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE player 
                SET is_injured = FALSE, injury_type = NULL, injury_description = NULL,
                    injury_recovery_day = NULL, injury_recovery_month = NULL, injury_recovery_year = NULL
                WHERE player_ID = %s
            """, [player_id])
            
            # Auto-reject pending approval requests since player is now healthy
            cursor.execute("""
                UPDATE medical_approval_request 
                SET status = 'rejected', response_notes = 'Player recovered'
                WHERE player_ID = %s AND status = 'pending'
            """, [player_id])
        
        return {'success': True, 'message': 'Player marked as recovered'}, None
    
    @staticmethod
    def set_injury_from_match(user_id: str, player_id: str, injury_type: str,
                               recovery_day: int, recovery_month: int, recovery_year: int):
        """
        Set injury for a player after match injury event.
        Called after referee reports injury during match.
        """
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        player = execute_query("""
            SELECT * FROM player WHERE player_ID = %s AND team_ID = %s
        """, [player_id, medical['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        # Validate recovery date
        sys_date = MedicalModel.get_system_date()
        recovery_date = date(recovery_year, recovery_month, recovery_day)
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if recovery_date < current_date:
            return None, "Recovery date must be today or in the future"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE player 
                SET is_injured = TRUE, injury_description = %s,
                    injury_recovery_day = %s, injury_recovery_month = %s, injury_recovery_year = %s
                WHERE player_ID = %s
            """, [injury_type, recovery_day, recovery_month, recovery_year, player_id])
        
        return {'success': True}, None
    
    # =====================================================
    # MEDICAL APPROVAL REQUESTS
    # =====================================================
    
    @staticmethod
    def get_pending_approvals(user_id: str):
        """Get pending medical approval requests from coach."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        return execute_query("""
            SELECT mar.*, 
                   p.player_ID, u.user_name as player_name, p.injury_description,
                   p.injury_recovery_day, p.injury_recovery_month, p.injury_recovery_year,
                   m.match_day, m.match_month, m.match_year,
                   ht.name as home_team, at.name as away_team
            FROM medical_approval_request mar
            JOIN player p ON mar.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN `match` m ON mar.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE p.team_ID = %s AND mar.status = 'pending'
            ORDER BY m.match_year, m.match_month, m.match_day
        """, [medical['team_ID']]), None
    
    @staticmethod
    def respond_to_approval(user_id: str, request_id: str, approve: bool, notes: str = None):
        """Approve or reject a medical approval request."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Verify request belongs to a player in medical's team
        request = execute_query("""
            SELECT mar.*, p.team_ID
            FROM medical_approval_request mar
            JOIN player p ON mar.player_ID = p.player_ID
            WHERE mar.request_ID = %s AND mar.status = 'pending'
        """, [request_id], fetch_one=True)
        
        if not request:
            return None, "Request not found or already processed"
        
        if request['team_ID'] != medical['team_ID']:
            return None, "Player not in your team"
        
        status = 'approved' if approve else 'rejected'
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE medical_approval_request 
                SET status = %s, medical_staff_ID = %s, 
                    response_notes = %s, responded_at = NOW()
                WHERE request_ID = %s
            """, [status, medical['medical_staff_ID'], notes, request_id])
        
        return {'success': True, 'status': status}, None
    
    @staticmethod
    def get_approval_history(user_id: str):
        """Get history of all approval requests for the team."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        return execute_query("""
            SELECT mar.*, 
                   u.user_name as player_name,
                   m.match_day, m.match_month, m.match_year,
                   ht.name as home_team, at.name as away_team
            FROM medical_approval_request mar
            JOIN player p ON mar.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN `match` m ON mar.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE p.team_ID = %s
            ORDER BY mar.created_at DESC
        """, [medical['team_ID']]), None
    
    # =====================================================
    # FIXTURES & STANDINGS (VIEW ONLY)
    # =====================================================
    
    @staticmethod
    def get_team_fixtures(user_id: str):
        """Get fixtures for medical staff's team."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        return execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name,
                   CASE WHEN m.home_team_ID = %s THEN 'home' ELSE 'away' END as team_side
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.home_team_ID = %s OR m.away_team_ID = %s
            ORDER BY m.match_year, m.match_month, m.match_day
        """, [medical['team_ID'], medical['team_ID'], medical['team_ID']]), None
    
    @staticmethod
    def get_league_standings(user_id: str):
        """Get league standings for medical staff's league."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        from .admin_model import AdminModel
        return AdminModel.get_standings(medical['league_ID']), None
    
    # =====================================================
    # MATCH DAY INJURY REPORTING
    # =====================================================
    
    @staticmethod
    def get_match_injuries_to_process(user_id: str):
        """Get injuries from today's matches that need recovery dates."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        sys_date = MedicalModel.get_system_date()
        
        # Get players who got injured today in a match but don't have recovery dates yet
        return execute_query("""
            SELECT DISTINCT p.*, u.user_name, me.event_ID, me.description as injury_description,
                   m.match_ID, ht.name as home_team, at.name as away_team
            FROM match_event me
            JOIN `match` m ON me.match_ID = m.match_ID
            JOIN player p ON me.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE me.event_type = 'injury'
              AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
              AND p.team_ID = %s
              AND p.injury_recovery_day IS NULL
        """, [sys_date['day'], sys_date['month'], sys_date['year'], medical['team_ID']]), None
