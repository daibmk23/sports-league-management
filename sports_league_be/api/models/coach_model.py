import uuid
from typing import List, Optional
from api.utils.db_utils import execute_query
from django.db import connection


class CoachModel:
    @staticmethod
    def get_squad(coach_id: str):
        sql = """
        SELECT 
            u.user_ID,
            u.user_name,
            p.position,
            p.canPlay,
            p.height,
            p.weight,
            p.age,
            p.nationality,
            p.wage,
            p.contract_date,
            p.contract_end_date,
            pit.jersey_number,
            CASE WHEN ih.recovery_end_date IS NOT NULL AND ih.recovery_end_date > CURDATE() THEN 'injured' ELSE 'available' END AS availability,
            ih.recovery_end_date,
            ih.severity AS injury_severity
        FROM coach c
        JOIN team t ON t.coach_ID = c.user_ID
        JOIN player_in_team pit ON pit.team_ID = t.team_ID
        JOIN player p ON p.user_ID = pit.player_ID
        JOIN user u ON u.user_ID = p.user_ID
        LEFT JOIN injury_history ih ON ih.user_ID = p.user_ID AND ih.recovery_end_date > CURDATE()
        WHERE c.user_ID = %s;
        """
        return execute_query(sql, [coach_id])

    @staticmethod
    def get_transfer_offers(coach_id: str, player_id: Optional[str] = None):
        if player_id:
            return execute_query(
                "SELECT * FROM transfer_offer WHERE player_ID = %s ORDER BY contract_date DESC",
                [player_id],
            )
        return execute_query(
            "SELECT * FROM transfer_offer WHERE coach_ID = %s ORDER BY contract_date DESC",
            [coach_id],
        )

    @staticmethod
    def create_transfer_offer(offer_id: str, player_id: str, coach_id: str, fee: float, contract_date: str, offered_end: str):
        sql = """
        INSERT INTO transfer_offer (offer_ID, player_ID, coach_ID, fee, contract_date, offered_contract_end_date)
        VALUES (%s, %s, %s, %s, %s, %s)
        """
        execute_query(sql, [offer_id, player_id, coach_id, fee, contract_date, offered_end])
        return offer_id

    @staticmethod
    def get_trainings(season: Optional[str] = None):
        params = []
        filter_sql = ""
        if season:
            filter_sql = "WHERE tr.season = %s"
            params.append(season)

        sql = f"""
        SELECT
            tr.training_ID,
            tr.type,
            tr.day,
            tr.month,
            tr.year,
            tr.week,
            tr.season,
            SUM(CASE WHEN tro.attended = TRUE THEN 1 ELSE 0 END) AS attended_count,
            COUNT(tro.player_ID) AS roster_size
        FROM training tr
        LEFT JOIN training_roster tro ON tro.training_ID = tr.training_ID
        {filter_sql}
        GROUP BY tr.training_ID, tr.type, tr.day, tr.month, tr.year, tr.week, tr.season
        ORDER BY tr.year, tr.month, tr.day;
        """
        return execute_query(sql, params)

    @staticmethod
    def add_training_roster(training_id: str, player_ids: List[str]):
        with connection.cursor() as cursor:
            for pid in player_ids:
                cursor.execute(
                    "INSERT INTO training_roster (player_ID, training_ID, attended) VALUES (%s, %s, %s)",
                    [pid, training_id, False],
                )
        return True

    @staticmethod
    def update_training_attendance(training_id: str, player_id: str, attended: bool):
        execute_query(
            "UPDATE training_roster SET attended = %s WHERE player_ID = %s AND training_ID = %s",
            [attended, player_id, training_id],
        )
        return True

    @staticmethod
    def player_is_injured(player_id: str):
        inj = execute_query(
            "SELECT user_ID FROM injury_history WHERE user_ID = %s AND recovery_end_date > CURDATE() LIMIT 1",
            [player_id],
        )
        return bool(inj)

    @staticmethod
    def medical_table_exists():
        exists = execute_query(
            "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'medical_approval'"
        )
        return bool(exists and exists[0].get("cnt"))

    @staticmethod
    def create_medical_request(player_id: str, target_id: str, reason: str):
        execute_query(
            "INSERT INTO medical_approval (player_ID, target_id, reason) VALUES (%s, %s, %s)",
            [player_id, target_id, reason],
        )
        return True
