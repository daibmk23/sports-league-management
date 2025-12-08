from api.utils.db_utils import execute_query


class StatisticModelV2:
    @staticmethod
    def top_league_players(limit: int = 10):
        sql = """
        SELECT
          u.user_ID,
          u.user_name,
          p.position,
          COALESCE(SUM(s.goal), 0) AS goals,
          COALESCE(SUM(s.assist), 0) AS assists
        FROM player p
        JOIN user u ON u.user_ID = p.user_ID
        LEFT JOIN match_roster_player mrp ON mrp.player_ID = p.user_ID
        LEFT JOIN statistic s ON s.statistic_ID = mrp.statistic_ID
        GROUP BY u.user_ID, u.user_name, p.position
        ORDER BY goals DESC, assists DESC
        LIMIT %s
        """
        return execute_query(sql, [limit])

    @staticmethod
    def player_cards(player_id: str):
        return execute_query(
            """
            SELECT pch.card_ID, pch.card_type, pch.match_id,
                   CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')) AS match_date
            FROM player_card_history pch
            LEFT JOIN `match` m ON m.match_id = pch.match_id
            WHERE pch.player_ID = %s
            ORDER BY m.year DESC, m.month DESC, m.day DESC
            """,
            [player_id],
        )
