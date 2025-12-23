"""
Medical Staff Model
Handles all medical operations: injury management, approval requests.
"""
import uuid
from datetime import date, timedelta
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
    
    @staticmethod
    def _generate_injury_id():
        """Generate next injury ID."""
        with connection.cursor() as cursor:
            cursor.execute("SELECT next_val FROM id_sequences WHERE name = 'injury_ID' FOR UPDATE")
            row = cursor.fetchone()
            if row:
                next_val = row[0]
                cursor.execute("UPDATE id_sequences SET next_val = next_val + 1 WHERE name = 'injury_ID'")
            else:
                next_val = 1
                cursor.execute("INSERT INTO id_sequences (name, next_val) VALUES ('injury_ID', 2)")
            return f"INJ{str(next_val).zfill(5)}"
    
    @staticmethod
    def _calculate_severity(recovery_days: int) -> str:
        """Calculate injury severity based on recovery days."""
        if recovery_days <= 3:
            return 'minor'
        elif recovery_days <= 7:
            return 'moderate'
        elif recovery_days <= 14:
            return 'serious'
        elif recovery_days <= 30:
            return 'severe'
        else:
            return 'critical'
    
    @staticmethod
    def _add_days_to_date(day: int, month: int, year: int, days: int):
        """Add days to a date and return new day, month, year."""
        d = date(year, month, day)
        new_date = d + timedelta(days=days)
        return new_date.day, new_date.month, new_date.year

    # =====================================================
    # INJURY MANAGEMENT
    # =====================================================
    
    @staticmethod
    def get_team_players(user_id: str):
        """Get all players in the team with their health status.
        
        Dynamically checks if recovery date has passed to show accurate injury status.
        """
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Get current system date
        sys_date = BaseModel.get_system_date()
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        players = execute_query("""
            SELECT p.player_ID, u.user_name as name, '' as surname, p.position,
                   p.jersey_number, p.nationality, p.age, p.market_value,
                   p.is_injured, p.injury_description as current_injury,
                   p.injury_recovery_day, p.injury_recovery_month, p.injury_recovery_year
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.team_ID = %s
            ORDER BY p.is_injured DESC, u.user_name
        """, [medical['team_ID']])
        
        # Check each player's recovery date and override is_injured if recovery date has passed
        for player in (players or []):
            if player.get('is_injured') and player.get('injury_recovery_year'):
                recovery_date = date(
                    player['injury_recovery_year'],
                    player['injury_recovery_month'],
                    player['injury_recovery_day']
                )
                if current_date >= recovery_date:
                    # Recovery date has passed, player should be considered recovered
                    player['is_injured'] = False
                    player['recovered_automatically'] = True
        
        return players, None
    
    @staticmethod
    def get_injured_players(user_id: str):
        """Get all injured players in the team.
        
        Only returns players whose recovery date has NOT yet passed.
        """
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Get current system date
        sys_date = BaseModel.get_system_date()
        
        # Only return players who are injured AND recovery date has not passed yet
        return execute_query("""
            SELECT p.player_ID, u.user_name as name, '' as surname, p.position,
                   p.injury_description as current_injury,
                   p.injury_recovery_day, p.injury_recovery_month, p.injury_recovery_year,
                   i.injury_ID, i.injury_type, i.severity, i.recovery_days,
                   i.injury_day, i.injury_month, i.injury_year,
                   i.injury_description as medical_notes
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN injury i ON p.player_ID = i.player_ID AND i.status = 'active'
            WHERE p.team_ID = %s AND p.is_injured = TRUE
              AND (
                  p.injury_recovery_year > %s OR
                  (p.injury_recovery_year = %s AND p.injury_recovery_month > %s) OR
                  (p.injury_recovery_year = %s AND p.injury_recovery_month = %s AND p.injury_recovery_day > %s)
              )
            ORDER BY p.injury_recovery_year, p.injury_recovery_month, p.injury_recovery_day
        """, [medical['team_ID'], 
              sys_date['year'], sys_date['year'], sys_date['month'],
              sys_date['year'], sys_date['month'], sys_date['day']]), None
    
    @staticmethod
    def get_all_injuries(user_id: str):
        """Get all injury records (active and recovered) for the team."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        injuries = execute_query("""
            SELECT i.*, u.user_name as player_name, '' as player_surname,
                   p.position as player_position
            FROM injury i
            JOIN player p ON i.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE i.team_ID = %s
            ORDER BY i.status ASC, i.injury_year DESC, i.injury_month DESC, i.injury_day DESC
        """, [medical['team_ID']])
        
        # Format for frontend
        result = []
        for inj in (injuries or []):
            result.append({
                'injury_ID': inj['injury_ID'],
                'player_ID': inj['player_ID'],
                'player_name': inj['player_name'],
                'player_surname': inj['player_surname'],
                'player_position': inj['player_position'],
                'injury_type': inj['injury_type'],
                'severity': inj['severity'],
                'start_day': inj['injury_day'],
                'start_month': inj['injury_month'],
                'start_year': inj['injury_year'],
                'end_day': inj['actual_recovery_day'],
                'end_month': inj['actual_recovery_month'],
                'end_year': inj['actual_recovery_year'],
                'expected_recovery_day': inj['recovery_day'],
                'expected_recovery_month': inj['recovery_month'],
                'expected_recovery_year': inj['recovery_year'],
                'recovery_days': inj['recovery_days'],
                'status': inj['status'],
                'medical_notes': inj['injury_description'],
                'estimated_recovery': inj['recovery_days'],
                'medical_details_filled': inj.get('medical_details_filled', False),
            })
        
        return result, None
    
    @staticmethod
    def add_injury(user_id: str, player_id: str, injury_type: str, 
                   injury_day: int, injury_month: int, injury_year: int,
                   recovery_days: int, medical_notes: str = None, match_id: str = None):
        """Add a new injury record for a player."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Check player is in team
        player = execute_query("""
            SELECT * FROM player WHERE player_ID = %s AND team_ID = %s
        """, [player_id, medical['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        # Check if player already has an active injury record
        existing_injury = execute_query("""
            SELECT injury_ID FROM injury WHERE player_ID = %s AND status = 'active'
        """, [player_id], fetch_one=True)
        
        if existing_injury:
            return None, "Player already has an active injury record. Mark as recovered first before adding new injury."
        
        # Validate injury date is not in the future
        sys_date = MedicalModel.get_system_date()
        injury_date = date(injury_year, injury_month, injury_day)
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if injury_date > current_date:
            return None, "Injury date cannot be in the future"
        
        # Calculate recovery date
        recovery_day, recovery_month, recovery_year = MedicalModel._add_days_to_date(
            injury_day, injury_month, injury_year, recovery_days
        )
        
        # Calculate severity
        severity = MedicalModel._calculate_severity(recovery_days)
        
        # Generate injury ID
        injury_id = MedicalModel._generate_injury_id()
        
        with connection.cursor() as cursor:
            # Insert injury record
            cursor.execute("""
                INSERT INTO injury (
                    injury_ID, player_ID, team_ID, injury_type, injury_description,
                    severity, injury_day, injury_month, injury_year,
                    recovery_day, recovery_month, recovery_year, recovery_days,
                    match_ID, medical_staff_ID, status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active')
            """, [
                injury_id, player_id, medical['team_ID'], injury_type, medical_notes,
                severity, injury_day, injury_month, injury_year,
                recovery_day, recovery_month, recovery_year, recovery_days,
                match_id, medical['medical_staff_ID']
            ])
            
            # Update player status
            cursor.execute("""
                UPDATE player 
                SET is_injured = TRUE, injury_description = %s,
                    injury_recovery_day = %s, injury_recovery_month = %s, injury_recovery_year = %s
                WHERE player_ID = %s
            """, [injury_type, recovery_day, recovery_month, recovery_year, player_id])
        
        return {
            'success': True, 
            'injury_ID': injury_id,
            'severity': severity,
            'recovery_date': f"{recovery_day}/{recovery_month}/{recovery_year}"
        }, None
    
    @staticmethod
    def add_injury_details(user_id: str, player_id: str, injury_type: str,
                           recovery_days: int, medical_notes: str = None):
        """
        Add/update injury details for an existing injury record.
        Used when referee has already reported the injury and medical staff needs to fill in details.
        The injury date comes from the referee's report (match date), not from medical staff.
        """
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
            return None, "Player is not currently injured"
        
        # Get existing injury record (created by referee)
        existing_injury = execute_query("""
            SELECT * FROM injury WHERE player_ID = %s AND status = 'active'
        """, [player_id], fetch_one=True)
        
        sys_date = MedicalModel.get_system_date()
        
        # Calculate severity
        severity = MedicalModel._calculate_severity(recovery_days)
        
        if existing_injury:
            # Update existing injury record with medical details
            # Use the injury date from the referee's report
            injury_day = existing_injury['injury_day']
            injury_month = existing_injury['injury_month']
            injury_year = existing_injury['injury_year']
            
            # Calculate recovery date from the original injury date
            recovery_day, recovery_month, recovery_year = MedicalModel._add_days_to_date(
                injury_day, injury_month, injury_year, recovery_days
            )
            
            with connection.cursor() as cursor:
                # Update injury record with medical details
                cursor.execute("""
                    UPDATE injury 
                    SET injury_type = %s, 
                        injury_description = %s,
                        severity = %s,
                        recovery_day = %s, recovery_month = %s, recovery_year = %s,
                        recovery_days = %s,
                        medical_staff_ID = %s,
                        medical_details_filled = TRUE
                    WHERE injury_ID = %s
                """, [
                    injury_type, medical_notes, severity,
                    recovery_day, recovery_month, recovery_year, recovery_days,
                    medical['medical_staff_ID'], existing_injury['injury_ID']
                ])
                
                # Update player status with recovery date
                cursor.execute("""
                    UPDATE player 
                    SET injury_description = %s,
                        injury_recovery_day = %s, injury_recovery_month = %s, injury_recovery_year = %s
                    WHERE player_ID = %s
                """, [injury_type, recovery_day, recovery_month, recovery_year, player_id])
            
            return {
                'success': True, 
                'injury_ID': existing_injury['injury_ID'],
                'severity': severity,
                'recovery_date': f"{recovery_day}/{recovery_month}/{recovery_year}",
                'updated': True
            }, None
        else:
            # No existing injury record - create a new one with current date as injury date
            injury_day = sys_date['day']
            injury_month = sys_date['month']
            injury_year = sys_date['year']
            
            # Calculate recovery date
            recovery_day, recovery_month, recovery_year = MedicalModel._add_days_to_date(
                injury_day, injury_month, injury_year, recovery_days
            )
            
            # Generate injury ID
            injury_id = MedicalModel._generate_injury_id()
            
            with connection.cursor() as cursor:
                # Insert new injury record
                cursor.execute("""
                    INSERT INTO injury (
                        injury_ID, player_ID, team_ID, injury_type, injury_description,
                        severity, injury_day, injury_month, injury_year,
                        recovery_day, recovery_month, recovery_year, recovery_days,
                        medical_staff_ID, status, medical_details_filled
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active', TRUE)
                """, [
                    injury_id, player_id, medical['team_ID'], injury_type, medical_notes,
                    severity, injury_day, injury_month, injury_year,
                    recovery_day, recovery_month, recovery_year, recovery_days,
                    medical['medical_staff_ID']
                ])
                
                # Update player status with recovery date
                cursor.execute("""
                    UPDATE player 
                    SET injury_description = %s,
                        injury_recovery_day = %s, injury_recovery_month = %s, injury_recovery_year = %s
                    WHERE player_ID = %s
                """, [injury_type, recovery_day, recovery_month, recovery_year, player_id])
            
            return {
                'success': True, 
                'injury_ID': injury_id,
                'severity': severity,
                'recovery_date': f"{recovery_day}/{recovery_month}/{recovery_year}",
                'created': True
            }, None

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
        
        sys_date = MedicalModel.get_system_date()
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE player 
                SET is_injured = FALSE, injury_description = NULL,
                    injury_recovery_day = NULL, injury_recovery_month = NULL, injury_recovery_year = NULL
                WHERE player_ID = %s
            """, [player_id])
            
            # Mark active injury record as recovered
            cursor.execute("""
                UPDATE injury 
                SET status = 'recovered',
                    actual_recovery_day = %s, actual_recovery_month = %s, actual_recovery_year = %s
                WHERE player_ID = %s AND status = 'active'
            """, [sys_date['day'], sys_date['month'], sys_date['year'], player_id])
            
            # Auto-reject pending approval requests since player is now healthy
            cursor.execute("""
                UPDATE medical_approval_request 
                SET status = 'rejected', response_notes = 'Player recovered'
                WHERE player_ID = %s AND status = 'pending'
            """, [player_id])
        
        return {'success': True, 'message': 'Player marked as recovered'}, None
    
    @staticmethod
    def mark_injury_recovered(user_id: str, injury_id: str):
        """Mark a specific injury as recovered by injury_ID."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Get the injury
        injury = execute_query("""
            SELECT * FROM injury WHERE injury_ID = %s AND team_ID = %s
        """, [injury_id, medical['team_ID']], fetch_one=True)
        
        if not injury:
            return None, "Injury record not found"
        
        if injury['status'] == 'recovered':
            return None, "Injury is already marked as recovered"
        
        sys_date = MedicalModel.get_system_date()
        
        with connection.cursor() as cursor:
            # Mark injury as recovered
            cursor.execute("""
                UPDATE injury 
                SET status = 'recovered',
                    actual_recovery_day = %s, actual_recovery_month = %s, actual_recovery_year = %s
                WHERE injury_ID = %s
            """, [sys_date['day'], sys_date['month'], sys_date['year'], injury_id])
            
            # Check if player has any other active injuries
            other_active = execute_query("""
                SELECT COUNT(*) as cnt FROM injury 
                WHERE player_ID = %s AND status = 'active' AND injury_ID != %s
            """, [injury['player_ID'], injury_id], fetch_one=True)
            
            # If no other active injuries, mark player as healthy
            if other_active['cnt'] == 0:
                cursor.execute("""
                    UPDATE player 
                    SET is_injured = FALSE, injury_description = NULL,
                        injury_recovery_day = NULL, injury_recovery_month = NULL, injury_recovery_year = NULL
                    WHERE player_ID = %s
                """, [injury['player_ID']])
        
        return {'success': True, 'message': 'Injury marked as recovered'}, None
    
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
        
        # Calculate recovery days
        recovery_days = (recovery_date - current_date).days
        severity = MedicalModel._calculate_severity(recovery_days)
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE player 
                SET is_injured = TRUE, injury_description = %s,
                    injury_recovery_day = %s, injury_recovery_month = %s, injury_recovery_year = %s
                WHERE player_ID = %s
            """, [injury_type, recovery_day, recovery_month, recovery_year, player_id])
            
            # Also create injury record
            injury_id = MedicalModel._generate_injury_id()
            
            cursor.execute("""
                INSERT INTO injury (
                    injury_ID, player_ID, team_ID, injury_type, injury_description,
                    severity, injury_day, injury_month, injury_year,
                    recovery_day, recovery_month, recovery_year, recovery_days,
                    medical_staff_ID, status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active')
            """, [
                injury_id, player_id, medical['team_ID'], injury_type, None,
                severity, sys_date['day'], sys_date['month'], sys_date['year'],
                recovery_day, recovery_month, recovery_year, recovery_days,
                medical['medical_staff_ID']
            ])
        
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
    # =====================================================
    # CLEARANCE REQUESTS (from coaches)
    # =====================================================
    
    @staticmethod
    def get_clearance_requests(user_id: str):
        """Get all clearance requests for the team."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # First, auto-deny expired requests (pending for more than 1 day)
        sys_date = MedicalModel.get_system_date()
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        # Get pending requests that are expired
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE clearance_request 
                SET status = 'auto_denied',
                    response_notes = 'Request expired (no response within 1 day)',
                    response_day = %s, response_month = %s, response_year = %s
                WHERE team_ID = %s 
                  AND status = 'pending'
                  AND DATEDIFF(%s, DATE(CONCAT(request_year, '-', LPAD(request_month, 2, '0'), '-', LPAD(request_day, 2, '0')))) > 1
            """, [
                sys_date['day'], sys_date['month'], sys_date['year'],
                medical['team_ID'],
                current_date.strftime('%Y-%m-%d')
            ])
        
        # Get all requests
        requests = execute_query("""
            SELECT cr.*, u.user_name as player_name, p.position as player_position,
                   m.match_day, m.match_month, m.match_year,
                   ht.name as home_team_name, at.name as away_team_name,
                   i.injury_type, i.severity, i.recovery_day, i.recovery_month, i.recovery_year,
                   cu.user_name as coach_name
            FROM clearance_request cr
            JOIN player p ON cr.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN `match` m ON cr.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN injury i ON cr.injury_ID = i.injury_ID
            LEFT JOIN coach c ON cr.coach_ID = c.coach_ID
            LEFT JOIN user cu ON c.user_ID = cu.user_ID
            WHERE cr.team_ID = %s
            ORDER BY 
                CASE cr.status WHEN 'pending' THEN 0 ELSE 1 END,
                cr.created_at DESC
        """, [medical['team_ID']])
        
        return requests, None
    
    @staticmethod
    def process_clearance_request(user_id: str, request_id: str, approve: bool, notes: str = None):
        """Approve or deny a clearance request.
        Approval only grants clearance for the specific match - player remains injured until original recovery date.
        """
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Get the request with match info
        request = execute_query("""
            SELECT cr.*, m.match_day, m.match_month, m.match_year
            FROM clearance_request cr
            JOIN `match` m ON cr.match_ID = m.match_ID
            WHERE cr.request_ID = %s AND cr.team_ID = %s
        """, [request_id, medical['team_ID']], fetch_one=True)
        
        if not request:
            return None, "Clearance request not found"
        
        if request['status'] != 'pending':
            return None, f"Request has already been {request['status']}"
        
        sys_date = MedicalModel.get_system_date()
        new_status = 'approved' if approve else 'denied'
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE clearance_request 
                SET status = %s, 
                    medical_staff_ID = %s,
                    response_notes = %s,
                    response_day = %s, response_month = %s, response_year = %s
                WHERE request_ID = %s
            """, [
                new_status, medical['medical_staff_ID'], notes,
                sys_date['day'], sys_date['month'], sys_date['year'],
                request_id
            ])
        
        match_date_str = f"{request['match_day']}/{request['match_month']}/{request['match_year']}"
        return {
            'success': True,
            'status': new_status,
            'message': f"Clearance request {new_status}" + (
                f". Player cleared for match on {match_date_str} only (remains injured until original recovery date)" 
                if approve else ""
            )
        }, None
    
    @staticmethod
    def update_recovery_date(user_id: str, player_id: str, new_day: int, new_month: int, new_year: int):
        """Update a player's recovery date. Can only shorten (move earlier), not extend."""
        medical = MedicalModel.get_medical_by_user_id(user_id)
        if not medical:
            return None, "Medical staff not found"
        
        # Get the player and verify they belong to the same team
        player = execute_query("""
            SELECT p.player_ID, u.user_name, p.team_ID, p.is_injured,
                   p.injury_recovery_day, p.injury_recovery_month, p.injury_recovery_year
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.player_ID = %s AND p.team_ID = %s
        """, [player_id, medical['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found or not in your team"
        
        if not player['is_injured']:
            return None, "Player is not currently injured"
        
        current_recovery_day = player.get('injury_recovery_day')
        current_recovery_month = player.get('injury_recovery_month')
        current_recovery_year = player.get('injury_recovery_year')
        
        if not all([current_recovery_day, current_recovery_month, current_recovery_year]):
            return None, "Player does not have a recovery date set"
        
        try:
            current_recovery_date = date(current_recovery_year, current_recovery_month, current_recovery_day)
            new_recovery_date = date(new_year, new_month, new_day)
        except (ValueError, TypeError) as e:
            return None, f"Invalid date: {str(e)}"
        
        # Only allow shortening, not extending
        if new_recovery_date >= current_recovery_date:
            return None, f"New recovery date must be earlier than current recovery date ({current_recovery_day}/{current_recovery_month}/{current_recovery_year}). You can only shorten recovery, not extend it."
        
        # Get system date to ensure new date is not in the past
        sys_date = MedicalModel.get_system_date()
        system_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if new_recovery_date < system_date:
            return None, f"New recovery date cannot be before today ({sys_date['day']}/{sys_date['month']}/{sys_date['year']})"
        
        with connection.cursor() as cursor:
            # Update player's recovery date
            cursor.execute("""
                UPDATE player 
                SET injury_recovery_day = %s, 
                    injury_recovery_month = %s, 
                    injury_recovery_year = %s
                WHERE player_ID = %s
            """, [new_day, new_month, new_year, player_id])
            
            # Also update injury record if exists
            cursor.execute("""
                UPDATE injury 
                SET recovery_day = %s, 
                    recovery_month = %s, 
                    recovery_year = %s
                WHERE player_ID = %s AND status = 'active'
            """, [new_day, new_month, new_year, player_id])
        
        return {
            'success': True,
            'player_name': player['user_name'],
            'old_recovery_date': f"{current_recovery_day}/{current_recovery_month}/{current_recovery_year}",
            'new_recovery_date': f"{new_day}/{new_month}/{new_year}",
            'message': f"Recovery date shortened from {current_recovery_day}/{current_recovery_month}/{current_recovery_year} to {new_day}/{new_month}/{new_year}"
        }, None