from typing import Optional
from api.utils.db_utils import execute_query
from django.db import connection


class MedicalModel:
    @staticmethod
    def staff_team(staff_id: str):
        row = execute_query("SELECT team_ID, year_of_experience FROM medical_staff WHERE user_ID = %s", [staff_id])
        if row:
            return row[0].get("team_ID"), row[0].get("year_of_experience", 0)
        return None, None

    @staticmethod
    def get_injuries(team_id: str):
        sql = """
        SELECT
            ih.user_ID,
            ih.injury_ID,
            ih.severity,
            ih.recovery_end_date,
            ih.injury_start_date,
            ih.match_id,
            u.user_name AS player_name,
            p.nationality,
            p.canPlay,
            pit.team_ID,
            t.name AS team_name
        FROM injury_history ih
        JOIN player p ON p.user_ID = ih.user_ID
        JOIN user u ON u.user_ID = ih.user_ID
        JOIN player_in_team pit ON pit.player_ID = ih.user_ID
        JOIN team t ON t.team_ID = pit.team_ID
        WHERE pit.team_ID = %s AND ih.recovery_end_date > CURDATE()
        ORDER BY ih.injury_start_date DESC;
        """
        return execute_query(sql, [team_id])

    @staticmethod
    def apply_treatment(player_id: str, injury_id: int, days_to_reduce: int):
        with connection.cursor() as cursor:
            cursor.execute(
                """
                UPDATE injury_history
                SET recovery_end_date = DATE_SUB(recovery_end_date, INTERVAL %s DAY),
                    severity = CASE WHEN recovery_end_date <= CURDATE() THEN 'Recovered' ELSE severity END
                WHERE user_ID = %s AND injury_ID = %s
                """,
                [days_to_reduce, player_id, injury_id],
            )
        return True

    @staticmethod
    def approvals_table_exists():
        exists = execute_query(
            "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'medical_approval'"
        )
        return bool(exists and exists[0].get("cnt"))

    @staticmethod
    def get_pending_approvals():
        sql = """
        SELECT ma.approval_ID, ma.player_ID, u.user_name AS player_name,
               ma.injury_ID, ma.match_id, ma.training_ID, ma.coach_ID,
               ma.approved, ma.note
        FROM medical_approval ma
        JOIN user u ON u.user_ID = ma.player_ID
        WHERE ma.approved = FALSE OR ma.approved IS NULL
        ORDER BY ma.approval_ID DESC
        """
        return execute_query(sql)

    @staticmethod
    def approve(approval_id: str, staff_id: str):
        execute_query(
            "UPDATE medical_approval SET approved = TRUE, staff_ID = %s WHERE approval_ID = %s",
            [staff_id, approval_id],
        )
        return True
