import uuid
from typing import Optional
from api.utils.db_utils import execute_query
from django.db import connection


class PlayerModel:
    """Model for Player operations."""

    @staticmethod
    def get_profile(player_id: str):
        """Get player profile with team info."""
        sql = """
            SELECT
                p.user_ID as player_id,
                u.user_name,
                u.email,
                p.position,
                p.age,
                p.nationality,
                p.height,
                p.weight,
                p.market_value,
                p.overall_rating,
                pc.team_ID,
                t.name AS team_name,
                pc.jersey_number,
                pc.wage,
                pc.contract_start_date,
                pc.contract_end_date,
                c.user_ID as coach_id,
                uc.user_name as coach_name,
                ms.user_ID as medical_id,
                um.user_name as medical_name,
                l.league_ID,
                l.name as league_name,
                l.current_day, l.current_month, l.current_year
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
            LEFT JOIN team t ON pc.team_ID = t.team_ID
            LEFT JOIN coach c ON t.team_ID = c.team_ID
            LEFT JOIN user uc ON c.user_ID = uc.user_ID
            LEFT JOIN medical_staff ms ON t.team_ID = ms.team_ID
            LEFT JOIN user um ON ms.user_ID = um.user_ID
            LEFT JOIN league l ON t.league_ID = l.league_ID
            WHERE p.user_ID = %s
        """
        rows = execute_query(sql, [player_id])
        return rows[0] if rows else None

    @staticmethod
    def get_alerts(player_id: str):
        """Get active alerts (injuries, suspensions) for player."""
        alerts = []

        # Check injuries
        injuries = execute_query("""
            SELECT severity, body_part, expected_recovery_date
            FROM player_injury
            WHERE player_ID = %s AND is_recovered = FALSE
        """, [player_id])

        for inj in injuries:
            alerts.append({
                'type': 'injury',
                'severity': inj['severity'],
                'body_part': inj['body_part'],
                'expected_recovery': str(inj['expected_recovery_date']) if inj['expected_recovery_date'] else None
            })

        # Check suspensions
        suspensions = execute_query("""
            SELECT yellow_cards, red_cards, suspension_matches_remaining, season
            FROM player_card_status
            WHERE player_ID = %s AND suspension_matches_remaining > 0
        """, [player_id])

        for sus in suspensions:
            alerts.append({
                'type': 'suspension',
                'matches_remaining': sus['suspension_matches_remaining'],
                'yellow_cards': sus['yellow_cards'],
                'red_cards': sus['red_cards'],
                'season': sus['season']
            })

        return alerts

    @staticmethod
    def get_stats(player_id: str, season: Optional[str] = None):
        """Get player season statistics."""
        params = [player_id]
        filter_sql = ""
        if season:
            filter_sql = "AND pss.season = %s"
            params.append(season)

        sql = f"""
            SELECT
                pss.season,
                pss.matches_played,
                pss.goals,
                pss.assists,
                pss.yellow_cards,
                pss.red_cards,
                pss.minutes_played,
                pss.average_rating,
                l.name as league_name
            FROM player_season_stats pss
            JOIN league l ON pss.league_ID = l.league_ID
            WHERE pss.player_ID = %s {filter_sql}
            ORDER BY pss.season DESC
        """
        return execute_query(sql, params)

    @staticmethod
    def get_match_stats(player_id: str):
        """Get stats from individual matches."""
        sql = """
            SELECT 
                m.match_ID,
                CONCAT(m.match_year, '-', LPAD(m.match_month, 2, '0'), '-', LPAD(m.match_day, 2, '0')) as match_date,
                ht.name as home_team, at.name as away_team,
                m.home_score, m.away_score,
                mr.minute_in, mr.minute_out,
                (SELECT COUNT(*) FROM match_event me WHERE me.match_ID = m.match_ID 
                    AND me.player_ID = %s AND me.event_type = 'goal') as goals,
                (SELECT COUNT(*) FROM match_event me WHERE me.match_ID = m.match_ID 
                    AND me.player_ID = %s AND me.event_type = 'assist') as assists
            FROM match_roster mr
            JOIN `match` m ON mr.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE mr.player_ID = %s
            ORDER BY m.match_year DESC, m.match_month DESC, m.match_day DESC
        """
        return execute_query(sql, [player_id, player_id, player_id])

    @staticmethod
    def get_injuries(player_id: str):
        """Get injury history."""
        sql = """
            SELECT 
                pi.injury_ID,
                pi.severity,
                pi.body_part,
                pi.injury_date,
                pi.expected_recovery_date,
                pi.actual_recovery_date,
                pi.is_recovered,
                m.match_ID,
                CONCAT(m.match_year, '-', LPAD(m.match_month, 2, '0'), '-', LPAD(m.match_day, 2, '0')) as match_date
            FROM player_injury pi
            LEFT JOIN match_event me ON pi.match_event_ID = me.event_ID
            LEFT JOIN `match` m ON me.match_ID = m.match_ID
            WHERE pi.player_ID = %s
            ORDER BY pi.injury_date DESC
        """
        return execute_query(sql, [player_id])

    @staticmethod
    def get_cards(player_id: str):
        """Get card history."""
        sql = """
            SELECT 
                me.event_ID,
                me.event_type,
                me.event_minute,
                cd.is_second_yellow,
                cd.reason,
                m.match_ID,
                CONCAT(m.match_year, '-', LPAD(m.match_month, 2, '0'), '-', LPAD(m.match_day, 2, '0')) as match_date,
                ht.name as home_team, at.name as away_team
            FROM match_event me
            JOIN card_detail cd ON me.event_ID = cd.event_ID
            JOIN `match` m ON me.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE me.player_ID = %s
            ORDER BY m.match_year DESC, m.match_month DESC, m.match_day DESC
        """
        return execute_query(sql, [player_id])

    @staticmethod
    def get_fixtures(player_id: str):
        """Get team fixtures if player has a team."""
        profile = PlayerModel.get_profile(player_id)
        if not profile or not profile.get('team_ID'):
            return []

        team_id = profile['team_ID']
        league_id = profile['league_ID']

        sql = """
            SELECT 
                m.match_ID, m.match_week, m.match_day, m.match_month, m.match_year,
                m.home_score, m.away_score, m.status,
                m.home_team_ID, ht.name as home_team_name,
                m.away_team_ID, at.name as away_team_name,
                CASE WHEN m.home_team_ID = %s OR m.away_team_ID = %s THEN TRUE ELSE FALSE END as is_my_match
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.league_ID = %s
            ORDER BY m.match_year, m.match_month, m.match_day
        """
        return execute_query(sql, [team_id, team_id, league_id])

    @staticmethod
    def get_standings(player_id: str):
        """Get standings if player has a team."""
        profile = PlayerModel.get_profile(player_id)
        if not profile or not profile.get('league_ID'):
            return []

        sql = """
            SELECT * FROM league_standings 
            WHERE league_ID = %s 
            ORDER BY points DESC, goal_difference DESC, goals_for DESC
        """
        return execute_query(sql, [profile['league_ID']])

    @staticmethod
    def get_training_invitations(player_id: str):
        """Get pending training invitations."""
        sql = """
            SELECT 
                tp.participation_ID,
                tp.training_ID,
                tp.response,
                ts.training_type,
                ts.training_day, ts.training_month, ts.training_year,
                ts.duration_minutes,
                ts.description,
                t.name as team_name,
                uc.user_name as coach_name
            FROM training_participation tp
            JOIN training_session ts ON tp.training_ID = ts.training_ID
            JOIN team t ON ts.team_ID = t.team_ID
            JOIN coach c ON ts.coach_ID = c.user_ID
            JOIN user uc ON c.user_ID = uc.user_ID
            WHERE tp.player_ID = %s AND tp.response = 'pending'
            ORDER BY ts.training_year, ts.training_month, ts.training_day
        """
        return execute_query(sql, [player_id])

    @staticmethod
    def respond_to_training(player_id: str, participation_id: str, response: str):
        """Respond to training invitation."""
        if response not in ['attending', 'not_attending']:
            raise ValueError("Response must be 'attending' or 'not_attending'")

        # Verify participation belongs to this player
        participation = execute_query("""
            SELECT * FROM training_participation 
            WHERE participation_ID = %s AND player_ID = %s
        """, [participation_id, player_id])

        if not participation:
            raise ValueError("Training invitation not found")

        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE training_participation 
                SET response = %s 
                WHERE participation_ID = %s
            """, [response, participation_id])

        return {'message': f'Response recorded: {response}'}

