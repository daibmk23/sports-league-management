import uuid
from typing import Optional
from api.utils.db_utils import execute_query
from django.db import connection


class RefereeModel:
    @staticmethod
    def get_matches(ref_id: str, season: Optional[str] = None):
        filters = ""
        params = [ref_id]
        if season:
            filters = "AND m.season = %s"
            params.append(season)
        sql = f"""
        SELECT
            m.match_id,
            m.week,
            m.season,
            m.leagueID,
            m.host_team_score,
            m.away_team_score,
            CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')) AS match_date,
            th.name AS host_team,
            ta.name AS away_team
        FROM direct d
        JOIN `match` m ON m.match_id = d.match_id
        JOIN team th ON th.team_ID = m.host_team_ID
        JOIN team ta ON ta.team_ID = m.away_team_ID
        WHERE d.referee_ID = %s {filters}
        ORDER BY m.week;
        """
        return execute_query(sql, params)

    @staticmethod
    def get_match_detail(match_id: str):
        info_sql = """
        SELECT
            m.match_id,
            m.week,
            m.season,
            m.leagueID,
            m.host_team_score,
            m.away_team_score,
            CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')) AS match_date,
            th.name AS host_team,
            ta.name AS away_team
        FROM `match` m
        JOIN team th ON th.team_ID = m.host_team_ID
        JOIN team ta ON ta.team_ID = m.away_team_ID
        WHERE m.match_id = %s
        """
        roster_sql = """
        SELECT
            mrp.match_id,
            p.user_ID,
            u.user_name,
            p.position,
            s.goal,
            s.assist,
            s.pass,
            s.corner,
            s.throw_in
        FROM match_roster_player mrp
        JOIN player p ON p.user_ID = mrp.player_ID
        JOIN user u ON u.user_ID = p.user_ID
        LEFT JOIN statistic s ON s.statistic_ID = mrp.statistic_ID
        WHERE mrp.match_id = %s
        """
        cards_sql = """
        SELECT
            pch.card_ID,
            pch.player_ID,
            u.user_name,
            pch.card_type
        FROM player_card_history pch
        JOIN user u ON u.user_ID = pch.player_ID
        WHERE pch.match_id = %s
        """
        info = execute_query(info_sql, [match_id])
        roster = execute_query(roster_sql, [match_id])
        cards = execute_query(cards_sql, [match_id])
        return {"match": info[0] if info else None, "roster": roster, "cards": cards}

    @staticmethod
    def increment_score(match_id: str, column: str):
        with connection.cursor() as cursor:
            cursor.execute(f"UPDATE `match` SET {column} = {column} + 1 WHERE match_id = %s", [match_id])
        return True

    @staticmethod
    def record_card(match_id: str, player_id: str, card_type: str):
        card_id = uuid.uuid4().hex[:8]
        execute_query(
            "INSERT INTO player_card_history (card_ID, player_ID, match_id, card_type) VALUES (%s, %s, %s, %s)",
            [card_id, player_id, match_id, card_type],
        )
        return card_id
