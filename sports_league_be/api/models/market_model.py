from api.utils.db_utils import execute_query
from django.db import connection


class MarketModel:
    """Data access for player market listings and transfers."""

    @staticmethod
    def list_listings(status=None):
        params = []
        filter_sql = ""
        if status:
            filter_sql = "WHERE l.status = %s"
            params.append(status)
        sql = f"""
            SELECT 
                l.listing_id,
                l.player_ID,
                pu.user_name AS player_name,
                l.listed_by_team,
                t.name AS team_name,
                l.price,
                l.status,
                l.created_at,
                l.expires_at
            FROM player_market_listing l
            LEFT JOIN user pu ON pu.user_ID = l.player_ID
            LEFT JOIN team t ON t.team_ID = l.listed_by_team
            {filter_sql}
            ORDER BY l.created_at DESC
        """
        return execute_query(sql, params)

    @staticmethod
    def list_transfers(limit=50):
        sql = """
            SELECT 
                tr.transfer_id,
                tr.player_ID,
                pu.user_name AS player_name,
                tr.from_team,
                tf.name AS from_team_name,
                tr.to_team,
                tt.name AS to_team_name,
                tr.price,
                tr.status,
                tr.contract_start,
                tr.contract_end,
                tr.created_at
            FROM transfer_transaction tr
            LEFT JOIN user pu ON pu.user_ID = tr.player_ID
            LEFT JOIN team tf ON tf.team_ID = tr.from_team
            LEFT JOIN team tt ON tt.team_ID = tr.to_team
            ORDER BY tr.created_at DESC
            LIMIT %s
        """
        return execute_query(sql, [limit])

    @staticmethod
    def create_listing(listing_id: str, player_id: str, listed_by_team: str, price: float, expires_at=None):
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO player_market_listing (listing_id, player_ID, listed_by_team, price, expires_at)
                VALUES (%s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE price = VALUES(price), expires_at = VALUES(expires_at), status='listed'
                """,
                [listing_id, player_id, listed_by_team, price, expires_at],
            )
            cursor.execute(
                """UPDATE player SET market_status = 'listed', listing_price = %s WHERE user_ID = %s""",
                [price, player_id],
            )
        return True

    @staticmethod
    def mark_listing_status(listing_id: str, status: str):
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE player_market_listing SET status = %s WHERE listing_id = %s",
                [status, listing_id],
            )
        return True

    @staticmethod
    def record_transfer(transfer_id: str, player_id: str, from_team: str, to_team: str, price: float, contract_start=None, contract_end=None):
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO transfer_transaction (transfer_id, player_ID, from_team, to_team, price, status, contract_start, contract_end)
                VALUES (%s, %s, %s, %s, %s, 'completed', %s, %s)
                ON DUPLICATE KEY UPDATE price = VALUES(price), contract_start = VALUES(contract_start), contract_end = VALUES(contract_end), status='completed'
                """,
                [transfer_id, player_id, from_team, to_team, price, contract_start, contract_end],
            )
            cursor.execute(
                """UPDATE player_market_listing SET status = 'sold' WHERE player_ID = %s""",
                [player_id],
            )
        return True
