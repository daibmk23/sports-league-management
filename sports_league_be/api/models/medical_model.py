import uuid
from typing import Optional
from api.utils.db_utils import execute_query
from django.db import connection


class MedicalModel:
    """Model for Medical Staff operations."""

    @staticmethod
    def get_staff_team(staff_id: str):
        """Get team info for medical staff."""
        sql = """
            SELECT ms.team_ID, ms.years_of_experience, ms.specialization,
                   t.name as team_name, t.league_ID,
                   l.name as league_name, l.season,
                   c.user_ID as coach_id, uc.user_name as coach_name
            FROM medical_staff ms
            JOIN team t ON ms.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN coach c ON t.team_ID = c.team_ID
            LEFT JOIN user uc ON c.user_ID = uc.user_ID
            WHERE ms.user_ID = %s
        """
        result = execute_query(sql, [staff_id])
        return result[0] if result else None

    @staticmethod
    def get_current_injuries(staff_id: str):
        """Get currently injured players in the team."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            return []

        sql = """
            SELECT 
                pi.injury_ID,
                pi.player_ID,
                u.user_name as player_name,
                p.position,
                pi.severity,
                pi.body_part,
                pi.injury_date,
                pi.expected_recovery_date,
                DATEDIFF(pi.expected_recovery_date, CURDATE()) as days_until_recovery,
                (SELECT COUNT(*) FROM medical_treatment mt WHERE mt.injury_ID = pi.injury_ID) as treatments_given
            FROM player_injury pi
            JOIN player p ON pi.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE pc.team_ID = %s AND pi.is_recovered = FALSE
            ORDER BY pi.expected_recovery_date
        """
        return execute_query(sql, [team_info['team_ID']])

    @staticmethod
    def get_all_injuries(staff_id: str):
        """Get all injury history for team players."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            return []

        sql = """
            SELECT 
                pi.injury_ID,
                pi.player_ID,
                u.user_name as player_name,
                p.position,
                pi.severity,
                pi.body_part,
                pi.injury_date,
                pi.expected_recovery_date,
                pi.actual_recovery_date,
                pi.is_recovered
            FROM player_injury pi
            JOIN player p ON pi.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE pc.team_ID = %s
            ORDER BY pi.injury_date DESC
        """
        return execute_query(sql, [team_info['team_ID']])

    @staticmethod
    def apply_treatment(staff_id: str, injury_id: str, days_reduced: int, notes: str = None):
        """Apply treatment to reduce recovery time."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            raise ValueError("Medical staff not found")

        # Get injury
        injury = execute_query("""
            SELECT pi.*, pc.team_ID
            FROM player_injury pi
            JOIN player_contract pc ON pi.player_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE pi.injury_ID = %s AND pi.is_recovered = FALSE
        """, [injury_id])

        if not injury:
            raise ValueError("Injury not found or already recovered")

        injury = injury[0]

        if injury['team_ID'] != team_info['team_ID']:
            raise ValueError("Player not in your team")

        # Calculate reduction based on experience
        max_reduction = min(days_reduced, team_info['years_of_experience'] + 1)

        treatment_id = uuid.uuid4().hex[:8]

        with connection.cursor() as cursor:
            # Create treatment record
            cursor.execute("""
                INSERT INTO medical_treatment 
                (treatment_ID, injury_ID, medical_staff_ID, treatment_date, days_reduced, notes)
                VALUES (%s, %s, %s, CURDATE(), %s, %s)
            """, [treatment_id, injury_id, staff_id, max_reduction, notes])

            # Update expected recovery date
            cursor.execute("""
                UPDATE player_injury 
                SET expected_recovery_date = DATE_SUB(expected_recovery_date, INTERVAL %s DAY)
                WHERE injury_ID = %s
            """, [max_reduction, injury_id])

            # Check if recovered
            cursor.execute("""
                UPDATE player_injury 
                SET is_recovered = TRUE, actual_recovery_date = CURDATE()
                WHERE injury_ID = %s AND expected_recovery_date <= CURDATE()
            """, [injury_id])

        return {
            'message': 'Treatment applied',
            'treatment_id': treatment_id,
            'days_reduced': max_reduction
        }

    @staticmethod
    def get_pending_approvals(staff_id: str):
        """Get pending medical approval requests."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            return []

        sql = """
            SELECT 
                ma.approval_ID,
                ma.player_ID,
                u.user_name as player_name,
                p.position,
                ma.match_ID,
                CONCAT(m.match_year, '-', LPAD(m.match_month, 2, '0'), '-', LPAD(m.match_day, 2, '0')) as match_date,
                ht.name as home_team, at.name as away_team,
                ma.requested_at,
                pi.severity as injury_severity,
                pi.body_part,
                pi.expected_recovery_date
            FROM medical_approval ma
            JOIN player p ON ma.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN `match` m ON ma.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
            LEFT JOIN player_injury pi ON p.user_ID = pi.player_ID AND pi.is_recovered = FALSE
            WHERE pc.team_ID = %s AND ma.status = 'pending'
            ORDER BY ma.requested_at
        """
        return execute_query(sql, [team_info['team_ID']])

    @staticmethod
    def respond_to_approval(staff_id: str, approval_id: str, approved: bool, notes: str = None):
        """Approve or reject a medical approval request."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            raise ValueError("Medical staff not found")

        # Verify approval exists and belongs to team
        approval = execute_query("""
            SELECT ma.*, pc.team_ID
            FROM medical_approval ma
            JOIN player_contract pc ON ma.player_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE ma.approval_ID = %s AND ma.status = 'pending'
        """, [approval_id])

        if not approval:
            raise ValueError("Approval not found or already processed")

        approval = approval[0]

        if approval['team_ID'] != team_info['team_ID']:
            raise ValueError("Player not in your team")

        status = 'approved' if approved else 'rejected'

        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE medical_approval 
                SET status = %s, medical_staff_ID = %s, notes = %s
                WHERE approval_ID = %s
            """, [status, staff_id, notes, approval_id])

        return {'message': f'Approval {status}'}

    @staticmethod
    def get_team_fixtures(staff_id: str):
        """Get team fixtures."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            return []

        sql = """
            SELECT 
                m.match_ID, m.match_week, m.match_day, m.match_month, m.match_year,
                m.home_score, m.away_score, m.status,
                m.home_team_ID, ht.name as home_team_name,
                m.away_team_ID, at.name as away_team_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.league_ID = %s
            ORDER BY m.match_year, m.match_month, m.match_day
        """
        return execute_query(sql, [team_info['league_ID']])

    @staticmethod
    def get_standings(staff_id: str):
        """Get league standings."""
        team_info = MedicalModel.get_staff_team(staff_id)
        if not team_info:
            return []

        sql = """
            SELECT * FROM league_standings 
            WHERE league_ID = %s 
            ORDER BY points DESC, goal_difference DESC, goals_for DESC
        """
        return execute_query(sql, [team_info['league_ID']])
