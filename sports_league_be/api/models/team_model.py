from api.utils.db_utils import execute_query
from django.db import connection


class TeamModel:
    """Data access for teams and player assignments."""

    @staticmethod
    def get_teams_with_roster():
        sql = """
        SELECT
          t.team_ID,
          t.name AS team_name,
          t.leagueID AS league_id,
          NULL AS team_country,
          NULL AS stadium,
          t.coach_ID AS coach_id,
          uc.user_name AS coach_name,
          u.user_ID,
          u.user_name,
          p.position,
          p.canPlay,
          p.contract_date,
          p.contract_end_date,
          pit.jersey_number
        FROM team t
        LEFT JOIN player_in_team pit ON pit.team_ID = t.team_ID
        LEFT JOIN player p ON p.user_ID = pit.player_ID
        LEFT JOIN user u ON u.user_ID = p.user_ID
        LEFT JOIN coach c ON c.user_ID = t.coach_ID
        LEFT JOIN user uc ON uc.user_ID = c.user_ID
        ORDER BY t.name, u.user_name;
        """
        return execute_query(sql)

    @staticmethod
    def get_players_with_team():
        sql = """
        SELECT
          u.user_ID,
          u.user_name,
          p.position,
          p.canPlay,
          p.contract_date,
          p.contract_end_date,
          pit.team_ID,
          t.name AS team_name,
          t.leagueID AS league_id,
          t.coach_ID AS coach_id,
          NULL AS team_country,
          NULL AS stadium,
          pit.jersey_number
        FROM user u
        JOIN player p ON p.user_ID = u.user_ID
        LEFT JOIN player_in_team pit ON pit.player_ID = p.user_ID
        LEFT JOIN team t ON t.team_ID = pit.team_ID
        ORDER BY u.user_name;
        """
        return execute_query(sql)

    @staticmethod
    def assign_player(player_id: str, team_id: str, jersey_number=None, contract_date=None, contract_end_date=None):
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO player_in_team (player_ID, team_ID, jersey_number)
                VALUES (%s, %s, %s)
                ON DUPLICATE KEY UPDATE team_ID = VALUES(team_ID), jersey_number = VALUES(jersey_number)
                """,
                [player_id, team_id, jersey_number],
            )
            if contract_date is not None or contract_end_date is not None:
                cursor.execute(
                    """
                    UPDATE player
                    SET contract_date = COALESCE(%s, contract_date),
                        contract_end_date = COALESCE(%s, contract_end_date)
                    WHERE user_ID = %s
                    """,
                    [contract_date, contract_end_date, player_id],
                )
        return True

    @staticmethod
    def get_referees():
        sql = """
        SELECT u.user_ID, u.user_name, r.licence_no, r.years_of_experience
        FROM referee r
        JOIN user u ON u.user_ID = r.user_ID
        WHERE u.is_deleted = FALSE
        ORDER BY u.user_name;
        """
        return execute_query(sql)

    @staticmethod
    def get_coaches_for_teams(team_ids):
        if not team_ids:
            return []
        placeholders = ",".join(["%s"] * len(team_ids))
        sql = f"""
        SELECT t.team_ID, u.user_ID AS coach_id, u.user_name AS coach_name
        FROM team t
        JOIN coach c ON c.user_ID = t.coach_ID
        JOIN user u ON u.user_ID = c.user_ID
        WHERE t.team_ID IN ({placeholders})
        """
        return execute_query(sql, team_ids)
