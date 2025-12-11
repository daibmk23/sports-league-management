from api.utils.db_utils import execute_query
from django.db import connection
from datetime import date
import uuid
from django.db import connection


def ensure_status_column():
    """Add status_code column if it doesn't exist (for compatibility with older DBs)."""
    with connection.cursor() as cursor:
        cursor.execute("SHOW COLUMNS FROM `match` LIKE 'status_code';")
        exists = cursor.fetchone()
        if not exists:
            try:
                cursor.execute("ALTER TABLE `match` ADD COLUMN status_code TINYINT DEFAULT 0 NOT NULL;")
            except Exception:
                # Ignore if another process added it concurrently
                pass
import time

class MatchModel:
    """
    Model for Match related queries.
    """

    @staticmethod
    def get_matches():
        """
        Returns matches compatible with MOCK_MATCHES structure.
        """
        ensure_status_column()
        query = """
            SELECT 
                m.match_id as id,
                m.week as round,
                m.round_no,
                m.leagueID as league,
                m.status_code,
                m.match_status,
                th.team_ID as home_id,
                th.name as home_name,
                ta.team_ID as away_id,
                ta.name as away_name, 
                CONCAT(m.year, '-', LPAD(m.month, 2, '0'), '-', LPAD(m.day, 2, '0')) as date_iso,
                r.user_ID as referee_id,
                ru.user_name as referee_name,
                CASE 
                    WHEN m.match_status = 'played' OR m.match_status = 'validated' THEN 'Finished'
                    WHEN (m.year < YEAR(CURDATE())) OR 
                         (m.year = YEAR(CURDATE()) AND m.month < MONTH(CURDATE())) OR
                         (m.year = YEAR(CURDATE()) AND m.month = MONTH(CURDATE()) AND m.day < DAY(CURDATE()))
                    THEN 'Finished'
                    ELSE 'Pending'
                END as status
            FROM `match` m
            JOIN team th ON m.host_team_ID = th.team_ID
            JOIN team ta ON m.away_team_ID = ta.team_ID
            LEFT JOIN referee r ON r.user_ID = m.referee_ID
            LEFT JOIN user ru ON ru.user_ID = r.user_ID
        """
        results = execute_query(query)
        
        # Post-processing to match strict JSON structure of MOCK_MATCHES
        # MOCK_MATCHES structure:
        # { 
        #   id: "...", round: 5, status: "...", date: "...", league: "...",
        #   teamHome: { id: "...", name: "..." },
        #   teamAway: { id: "...", name: "..." }
        # }
        
        formatted_matches = []
        if results:
            for row in results:
                formatted_matches.append({
                    'id': row['id'],
                    'round': row['round'],
                    'roundNo': row.get('round_no'),
                    'league': row['league'],
                    'status': row['status'],
                    'matchStatus': row.get('match_status'),
                    'date': row['date_iso'],
                    'referee': {'id': row.get('referee_id'), 'name': row.get('referee_name')},
                    'teamHome': {'id': row['home_id'], 'name': row['home_name']},
                    'teamAway': {'id': row['away_id'], 'name': row['away_name']}
                })
        return formatted_matches

    @staticmethod
    def get_match_detail(match_id: str):
        """Return single match with roster."""
        ensure_status_column()
        query = """
            SELECT 
                m.match_id as id,
                m.week as round,
                m.round_no,
                m.leagueID as league,
                m.status_code,
                m.match_status,
                m.host_team_score,
                m.away_team_score,
                th.team_ID as home_id,
                th.name as home_name,
                ta.team_ID as away_id,
                ta.name as away_name, 
                CONCAT(m.year, '-', LPAD(m.month, 2, '0'), '-', LPAD(m.day, 2, '0')) as date_iso,
                r.user_ID as referee_id,
                ru.user_name as referee_name,
                CASE 
                    WHEN m.match_status = 'played' OR m.match_status = 'validated' THEN 'Finished'
                    ELSE 'Pending'
                END as status
            FROM `match` m
            JOIN team th ON m.host_team_ID = th.team_ID
            JOIN team ta ON m.away_team_ID = ta.team_ID
            LEFT JOIN referee r ON r.user_ID = m.referee_ID
            LEFT JOIN user ru ON ru.user_ID = r.user_ID
            WHERE m.match_id = %s
        """
        results = execute_query(query, [match_id])
        if not results:
            return None
        row = results[0]
        
        # Get rosters
        home_roster = MatchModel._get_team_roster(row['home_id'], match_id)
        away_roster = MatchModel._get_team_roster(row['away_id'], match_id)
        
        return {
            'id': row['id'],
            'round': row['round'],
            'roundNo': row.get('round_no'),
            'league': row['league'],
            'status': row['status'],
            'matchStatus': row.get('match_status'),
            'date': row['date_iso'],
            'score': {'home': row.get('host_team_score', 0), 'away': row.get('away_team_score', 0)},
            'referee': {'id': row.get('referee_id'), 'name': row.get('referee_name')},
            'teamHome': {'id': row['home_id'], 'name': row['home_name'], 'roster': home_roster},
            'teamAway': {'id': row['away_id'], 'name': row['away_name'], 'roster': away_roster}
        }

    @staticmethod
    def _get_team_roster(team_id: str, match_id: str = None):
        """Get team roster - from match_roster_player if available, else from player_in_team."""
        # First try match roster
        if match_id:
            roster_query = """
                SELECT 
                    mrp.player_ID as id,
                    u.user_name as name,
                    mrp.slot_no as number,
                    p.position,
                    CASE 
                        WHEN ih.user_ID IS NOT NULL AND ih.recovery_end_date > CURDATE() THEN 'injured'
                        WHEN pch.card_type = 'Red' AND pch.match_id = mrp.match_id THEN 'suspended'
                        ELSE 'eligible'
                    END as status
                FROM match_roster_player mrp
                JOIN user u ON u.user_ID = mrp.player_ID
                JOIN player p ON p.user_ID = mrp.player_ID
                LEFT JOIN injury_history ih ON ih.user_ID = mrp.player_ID AND ih.recovery_end_date > CURDATE()
                LEFT JOIN player_card_history pch ON pch.player_ID = mrp.player_ID AND pch.card_type = 'Red'
                WHERE mrp.match_id = %s AND mrp.team_ID = %s
                ORDER BY mrp.slot_no
            """
            roster = execute_query(roster_query, [match_id, team_id])
            if roster:
                return roster
        
        # Fallback to team players
        team_query = """
            SELECT 
                pit.player_ID as id,
                u.user_name as name,
                pit.jersey_number as number,
                p.position,
                CASE 
                    WHEN ih.user_ID IS NOT NULL AND ih.recovery_end_date > CURDATE() THEN 'injured'
                    WHEN p.canPlay = FALSE THEN 'injured'
                    ELSE 'eligible'
                END as status
            FROM player_in_team pit
            JOIN user u ON u.user_ID = pit.player_ID
            JOIN player p ON p.user_ID = pit.player_ID
            LEFT JOIN injury_history ih ON ih.user_ID = pit.player_ID AND ih.recovery_end_date > CURDATE()
            WHERE pit.team_ID = %s
            ORDER BY pit.jersey_number
        """
        return execute_query(team_query, [team_id])

    @staticmethod
    def get_match_events(match_id: str):
        """Return ordered minute-by-minute events for a match."""
        query = """
            SELECT 
                me.event_id,
                me.match_id,
                me.team_ID,
                t.name AS team_name,
                me.player_ID,
                pu.user_name AS player_name,
                me.assist_player_ID,
                au.user_name AS assist_player_name,
                me.minute,
                me.event_type,
                me.severity,
                me.recovery_days,
                me.note,
                me.entered_by_referee,
                ru.user_name AS entered_by_referee_name
            FROM match_event me
            LEFT JOIN team t ON t.team_ID = me.team_ID
            LEFT JOIN user pu ON pu.user_ID = me.player_ID
            LEFT JOIN user au ON au.user_ID = me.assist_player_ID
            LEFT JOIN user ru ON ru.user_ID = me.entered_by_referee
            WHERE me.match_id = %s
            ORDER BY me.minute ASC, me.event_id ASC
        """
        return execute_query(query, [match_id])

    @staticmethod
    def create_match(payload: dict):
        """
        Insert a new match row. Expects host_team_ID, away_team_ID, day, month, year, week, season, leagueID.
        """
        ensure_status_column()
        host = payload.get("host_team_ID")
        away = payload.get("away_team_ID")
        if not host or not away:
            raise ValueError("host_team_ID and away_team_ID are required")
        if host == away:
            raise ValueError("host_team_ID and away_team_ID must differ")

        def to_int(value, default=0):
            try:
                return int(value)
            except (TypeError, ValueError):
                return default
        # Generate/accept an 8-char match_id (table is VARCHAR(8))
        match_id = payload.get("match_id")
        if not match_id:
            match_id = uuid.uuid4().hex[:8]
        match_id = str(match_id)[:8]
        cols = ["match_id"]
        vals = [match_id]
        placeholders = ["%s"]

        numeric_fields = [
            ("host_team_score", to_int(payload.get("host_team_score"), 0)),
            ("away_team_score", to_int(payload.get("away_team_score"), 0)),
            ("day", to_int(payload.get("day"))),
            ("month", to_int(payload.get("month"))),
            ("year", to_int(payload.get("year"))),
            ("week", to_int(payload.get("week"), 0)),
            ("status_code", to_int(payload.get("status_code"), 0)),
        ]
        for col, val in numeric_fields:
            cols.append(col)
            vals.append(val)
            placeholders.append("%s")

        # Season / league with safe defaults to satisfy NOT NULL/FK constraints
        season_val = payload.get("season") or "2025/26"
        league_val = (payload.get("leagueID") or "").strip()
        if not league_val:
            raise ValueError("leagueID is required")
        league_val = league_val[:8]  # table is VARCHAR(8)
        cols.extend(["season", "leagueID"])
        vals.extend([season_val, league_val])
        placeholders.extend(["%s", "%s"])

        # Required team fields
        cols.extend(["host_team_ID", "away_team_ID"])
        vals.extend([host, away])
        placeholders.extend(["%s", "%s"])

        with connection.cursor() as cursor:
            cursor.execute(
                f"INSERT INTO `match` ({', '.join(cols)}) VALUES ({', '.join(placeholders)})",
                vals,
            )
            return cursor.lastrowid

    @staticmethod
    def update_match(match_id: str, payload: dict):
        """
        Update existing match fields.
        """
        fields = []
        params = []
        for key in [
            ("host_team_score", "host_team_score"),
            ("away_team_score", "away_team_score"),
            ("day", "day"),
            ("month", "month"),
            ("year", "year"),
            ("week", "week"),
            ("status_code", "status_code"),
            ("season", "season"),
            ("leagueID", "leagueID"),
            ("host_team_ID", "host_team_ID"),
            ("away_team_ID", "away_team_ID"),
        ]:
            payload_key, col = key
            if payload_key in payload and payload[payload_key] is not None:
                fields.append(f"{col} = %s")
                params.append(payload[payload_key])

        if not fields:
            return False

        if "host_team_ID" in payload and "away_team_ID" in payload:
            if payload.get("host_team_ID") == payload.get("away_team_ID"):
                raise ValueError("host_team_ID and away_team_ID must differ")

        params.append(match_id)
        sql = f"UPDATE `match` SET {', '.join(fields)} WHERE match_id = %s"
        with connection.cursor() as cursor:
            cursor.execute(sql, params)
            return cursor.rowcount > 0

    @staticmethod
    def assign_referee(match_id: str, referee_id: str):
        """
        Assign or reassign a referee using upsert into direct.
        """
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO direct (match_id, referee_ID) VALUES (%s, %s)
                ON DUPLICATE KEY UPDATE referee_ID = VALUES(referee_ID)
                """,
                [match_id, referee_id],
            )
            return True

    @staticmethod
    def get_league_standings(league_id: str, season: str):
        """
        Returns standings using a view if present or inline aggregation.
        """
        query = """
        SELECT
            t.team_ID,
            t.name AS team_name,
            SUM(CASE WHEN m.match_id IS NOT NULL THEN 1 ELSE 0 END) AS played,
            SUM(CASE WHEN m.host_team_ID = t.team_ID AND m.host_team_score > m.away_team_score THEN 1
                     WHEN m.away_team_ID = t.team_ID AND m.away_team_score > m.host_team_score THEN 1
                     ELSE 0 END) AS wins,
            SUM(CASE WHEN m.host_team_score = m.away_team_score AND m.match_id IS NOT NULL THEN 1 ELSE 0 END) AS draws,
            SUM(CASE WHEN m.host_team_ID = t.team_ID AND m.host_team_score < m.away_team_score THEN 1
                     WHEN m.away_team_ID = t.team_ID AND m.away_team_score < m.host_team_score THEN 1
                     ELSE 0 END) AS losses,
            SUM(CASE WHEN m.host_team_ID = t.team_ID THEN m.host_team_score ELSE m.away_team_score END) AS goals_for,
            SUM(CASE WHEN m.host_team_ID = t.team_ID THEN m.away_team_score ELSE m.host_team_score END) AS goals_against,
            (SUM(CASE WHEN m.host_team_ID = t.team_ID THEN m.host_team_score ELSE m.away_team_score END) -
             SUM(CASE WHEN m.host_team_ID = t.team_ID THEN m.away_team_score ELSE m.host_team_score END)) AS goal_diff,
            (SUM(CASE
                 WHEN (m.host_team_ID = t.team_ID AND m.host_team_score > m.away_team_score) OR (m.away_team_ID = t.team_ID AND m.away_team_score > m.host_team_score) THEN 3
                 WHEN m.host_team_score = m.away_team_score AND m.match_id IS NOT NULL THEN 1
                 ELSE 0 END)) AS points
        FROM team t
        LEFT JOIN `match` m
          ON (m.host_team_ID = t.team_ID OR m.away_team_ID = t.team_ID)
         AND m.leagueID = %s AND m.season = %s
        WHERE t.leagueID = %s
        GROUP BY t.team_ID, t.name
        ORDER BY points DESC, goal_diff DESC, goals_for DESC;
        """
        return execute_query(query, [league_id, season, league_id])
