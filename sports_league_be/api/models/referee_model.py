import uuid
from typing import Optional
from api.utils.db_utils import execute_query
from django.db import connection


class RefereeModel:
    """
    Model for referee operations - match viewing, event recording (goals, cards, injuries).
    Uses new schema: match, match_roster, match_event, goal_detail, card_detail, injury_detail.
    """

    @staticmethod
    def get_referee_by_user(user_id: str):
        """Get referee record by user_id."""
        sql = "SELECT * FROM referee WHERE user_id = %s"
        result = execute_query(sql, [user_id])
        return result[0] if result else None

    @staticmethod
    def get_matches(ref_id: str, season: Optional[str] = None, status: Optional[str] = None):
        """Get matches assigned to referee."""
        filters = []
        params = [ref_id]
        
        if season:
            filters.append("AND m.season = %s")
            params.append(season)
        if status:
            filters.append("AND m.status = %s")
            params.append(status)
        
        filter_str = " ".join(filters)
        
        sql = f"""
        SELECT
            m.match_id,
            m.week,
            m.season,
            m.league_id,
            m.home_score,
            m.away_score,
            m.status,
            m.match_date,
            th.team_id AS home_team_ID,
            th.name AS host_team_name,
            ta.team_id AS away_team_ID,
            ta.name AS away_team_name,
            s.name AS stadium_name,
            l.current_day
        FROM `match` m
        JOIN team th ON th.team_id = m.home_team_ID
        JOIN team ta ON ta.team_id = m.away_team_ID
        LEFT JOIN stadium s ON s.stadium_id = m.stadium_id
        JOIN league l ON l.league_id = m.league_id
        WHERE m.referee_id = %s {filter_str}
        ORDER BY m.match_date, m.week;
        """
        return execute_query(sql, params)

    @staticmethod
    def get_todays_match(ref_id: str):
        """Get today's match for the referee (status = scheduled and match_date = current_day)."""
        sql = """
        SELECT
            m.match_id,
            m.week,
            m.season,
            m.league_id,
            m.home_score,
            m.away_score,
            m.status,
            m.match_date,
            th.team_id AS home_team_ID,
            th.name AS host_team_name,
            ta.team_id AS away_team_ID,
            ta.name AS away_team_name,
            s.name AS stadium_name
        FROM `match` m
        JOIN team th ON th.team_id = m.home_team_ID
        JOIN team ta ON ta.team_id = m.away_team_ID
        LEFT JOIN stadium s ON s.stadium_id = m.stadium_id
        JOIN league l ON l.league_id = m.league_id
        WHERE m.referee_id = %s 
          AND m.status = 'scheduled'
          AND m.match_date = l.current_day
        LIMIT 1;
        """
        result = execute_query(sql, [ref_id])
        return result[0] if result else None

    @staticmethod
    def get_match_detail(match_id: str):
        """Get full match details including rosters and events."""
        # Match info
        info_sql = """
        SELECT
            m.match_id,
            m.week,
            m.season,
            m.league_id,
            m.home_score,
            m.away_score,
            m.status,
            m.match_date,
            th.team_id AS home_team_ID,
            th.name AS host_team_name,
            ta.team_id AS away_team_ID,
            ta.name AS away_team_name,
            s.name AS stadium_name,
            CONCAT(u.first_name, ' ', u.last_name) AS referee_name
        FROM `match` m
        JOIN team th ON th.team_id = m.home_team_ID
        JOIN team ta ON ta.team_id = m.away_team_ID
        LEFT JOIN stadium s ON s.stadium_id = m.stadium_id
        LEFT JOIN referee r ON r.referee_id = m.referee_id
        LEFT JOIN user u ON u.user_id = r.user_id
        WHERE m.match_id = %s
        """
        
        # Get rosters
        roster_sql = """
        SELECT
            mr.roster_id,
            mr.team_id,
            t.name AS team_name,
            mr.player_id,
            CONCAT(u.first_name, ' ', u.last_name) AS player_name,
            p.position,
            p.overall_rating
        FROM match_roster mr
        JOIN team t ON t.team_id = mr.team_id
        JOIN player p ON p.player_id = mr.player_id
        JOIN user u ON u.user_id = p.user_id
        WHERE mr.match_id = %s
        ORDER BY t.team_id, p.position
        """
        
        # Get events (goals, cards, injuries)
        events_sql = """
        SELECT
            me.event_id,
            me.event_type,
            me.event_minute,
            me.player_id,
            CONCAT(u.first_name, ' ', u.last_name) AS player_name,
            t.name AS team_name,
            -- Goal details
            gd.assist_player_id,
            CONCAT(au.first_name, ' ', au.last_name) AS assist_player_name,
            -- Card details
            cd.card_type,
            cd.reason AS card_reason,
            -- Injury details
            id.injury_type,
            id.severity
        FROM match_event me
        JOIN player p ON p.player_id = me.player_id
        JOIN user u ON u.user_id = p.user_id
        LEFT JOIN player_contract pc ON pc.player_id = p.player_id AND pc.status = 'active'
        LEFT JOIN team t ON t.team_id = pc.team_id
        LEFT JOIN goal_detail gd ON gd.event_id = me.event_id
        LEFT JOIN player ap ON ap.player_id = gd.assist_player_id
        LEFT JOIN user au ON au.user_id = ap.user_id
        LEFT JOIN card_detail cd ON cd.event_id = me.event_id
        LEFT JOIN injury_detail id ON id.event_id = me.event_id
        WHERE me.match_id = %s
        ORDER BY me.event_minute
        """
        
        info = execute_query(info_sql, [match_id])
        roster = execute_query(roster_sql, [match_id])
        events = execute_query(events_sql, [match_id])
        
        # Organize roster by team
        host_roster = []
        away_roster = []
        match_info = info[0] if info else None
        
        if match_info and roster:
            for r in roster:
                if r['team_id'] == match_info['home_team_ID']:
                    host_roster.append(r)
                else:
                    away_roster.append(r)
        
        return {
            "match": match_info,
            "host_roster": host_roster,
            "away_roster": away_roster,
            "events": events
        }

    @staticmethod
    def start_match(match_id: str, ref_id: str):
        """Start a match (change status from scheduled/ready to in_progress)."""
        # Verify referee is assigned
        check_sql = "SELECT match_id, status FROM `match` WHERE match_id = %s AND referee_id = %s"
        result = execute_query(check_sql, [match_id, ref_id])
        
        if not result:
            raise ValueError("Match not found or not assigned to you")
        if result[0]['status'] not in ['scheduled', 'ready']:
            raise ValueError(f"Match cannot be started - current status: {result[0]['status']}")
        
        # Verify both teams have submitted rosters
        roster_check = "SELECT COUNT(DISTINCT team_id) as team_count FROM match_roster WHERE match_id = %s"
        roster_result = execute_query(roster_check, [match_id])
        
        if not roster_result or roster_result[0]['team_count'] < 2:
            raise ValueError("Both teams must submit rosters before match can start")
        
        # Update status
        with connection.cursor() as cursor:
            cursor.execute("UPDATE `match` SET status = 'in_progress' WHERE match_id = %s", [match_id])
        
        return {"message": "Match started", "match_id": match_id}

    @staticmethod
    def record_goal(match_id: str, player_id: str, event_minute: int, ref_id: str, assist_player_id: Optional[str] = None):
        """Record a goal event."""
        # Verify match is in progress
        match_sql = "SELECT status, home_team_ID, away_team_ID FROM `match` WHERE match_id = %s"
        match_result = execute_query(match_sql, [match_id])
        
        if not match_result:
            raise ValueError("Match not found")
        if match_result[0]['status'] != 'in_progress':
            raise ValueError("Goals can only be recorded for in-progress matches")
        
        # Verify player is in match roster and get their team
        roster_sql = "SELECT team_id FROM match_roster WHERE match_id = %s AND player_id = %s"
        roster_result = execute_query(roster_sql, [match_id, player_id])
        
        if not roster_result:
            raise ValueError("Player is not in match roster")
        
        player_team_id = roster_result[0]['team_id']
        
        # Create event with 8-character hex ID
        event_id = uuid.uuid4().hex[:8]
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO match_event (event_ID, match_ID, event_type, event_minute, player_ID, created_by_referee_ID) VALUES (%s, %s, 'goal', %s, %s, %s)",
                [event_id, match_id, event_minute, player_id, ref_id]
            )
            cursor.execute(
                "INSERT INTO goal_detail (event_ID, assist_player_ID) VALUES (%s, %s)",
                [event_id, assist_player_id]
            )
            
            # Update score
            if player_team_id == match_result[0]['home_team_ID']:
                cursor.execute("UPDATE `match` SET home_score = home_score + 1 WHERE match_ID = %s", [match_id])
            else:
                cursor.execute("UPDATE `match` SET away_score = away_score + 1 WHERE match_ID = %s", [match_id])
                cursor.execute("UPDATE `match` SET away_score = away_score + 1 WHERE match_id = %s", [match_id])
        
        return {"event_id": event_id, "message": "Goal recorded"}

    @staticmethod
    def record_card(match_id: str, player_id: str, card_type: str, event_minute: int, reason: Optional[str] = None):
        """Record a card event (Yellow, Red, Yellow-Red)."""
        # Verify match is in progress
        match_sql = "SELECT status FROM `match` WHERE match_id = %s"
        match_result = execute_query(match_sql, [match_id])
        
        if not match_result:
            raise ValueError("Match not found")
        if match_result[0]['status'] != 'in_progress':
            raise ValueError("Cards can only be recorded for in-progress matches")
        
        # Verify player is in roster
        roster_sql = "SELECT roster_id FROM match_roster WHERE match_id = %s AND player_id = %s"
        roster_result = execute_query(roster_sql, [match_id, player_id])
        
        if not roster_result:
            raise ValueError("Player is not in match roster")
        
        if card_type not in ['Yellow', 'Red', 'Yellow-Red']:
            raise ValueError("Invalid card type. Must be Yellow, Red, or Yellow-Red")
        
        # Create event
        event_id = str(uuid.uuid4())
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO match_event (event_id, match_id, event_type, event_minute, player_id) VALUES (%s, %s, 'card', %s, %s)",
                [event_id, match_id, event_minute, player_id]
            )
            cursor.execute(
                "INSERT INTO card_detail (event_id, card_type, reason) VALUES (%s, %s, %s)",
                [event_id, card_type, reason]
            )
            
            # Update player card status
            # Check existing card status
            status_sql = "SELECT status_id, yellow_cards, is_suspended FROM player_card_status WHERE player_id = %s"
            status_result = execute_query(status_sql, [player_id])
            
            suspension_matches = 0
            if card_type == 'Red' or card_type == 'Yellow-Red':
                suspension_matches = 1  # 1 match suspension for red cards
            
            if status_result:
                if card_type == 'Yellow':
                    new_yellows = status_result[0]['yellow_cards'] + 1
                    # Two yellows in same match = Yellow-Red handled separately
                    cursor.execute(
                        "UPDATE player_card_status SET yellow_cards = %s WHERE player_id = %s",
                        [new_yellows, player_id]
                    )
                elif card_type in ['Red', 'Yellow-Red']:
                    cursor.execute(
                        "UPDATE player_card_status SET is_suspended = TRUE, suspension_matches = suspension_matches + %s WHERE player_id = %s",
                        [suspension_matches, player_id]
                    )
            else:
                # Create new status record
                status_id = str(uuid.uuid4())
                yellows = 1 if card_type == 'Yellow' else 0
                is_suspended = card_type in ['Red', 'Yellow-Red']
                cursor.execute(
                    "INSERT INTO player_card_status (status_id, player_id, yellow_cards, is_suspended, suspension_matches) VALUES (%s, %s, %s, %s, %s)",
                    [status_id, player_id, yellows, is_suspended, suspension_matches]
                )
        
        return {"event_id": event_id, "message": f"{card_type} card recorded"}

    @staticmethod
    def record_injury(match_id: str, player_id: str, event_minute: int, injury_type: str, severity: str, recovery_days: int):
        """Record an injury event."""
        # Verify match is in progress
        match_sql = "SELECT status FROM `match` WHERE match_id = %s"
        match_result = execute_query(match_sql, [match_id])
        
        if not match_result:
            raise ValueError("Match not found")
        if match_result[0]['status'] != 'in_progress':
            raise ValueError("Injuries can only be recorded for in-progress matches")
        
        # Verify player is in roster
        roster_sql = "SELECT roster_id FROM match_roster WHERE match_id = %s AND player_id = %s"
        roster_result = execute_query(roster_sql, [match_id, player_id])
        
        if not roster_result:
            raise ValueError("Player is not in match roster")
        
        if severity not in ['minor', 'moderate', 'severe']:
            raise ValueError("Invalid severity. Must be minor, moderate, or severe")
        
        # Create event
        event_id = str(uuid.uuid4())
        injury_id = str(uuid.uuid4())
        
        with connection.cursor() as cursor:
            # Record match event
            cursor.execute(
                "INSERT INTO match_event (event_id, match_id, event_type, event_minute, player_id) VALUES (%s, %s, 'injury', %s, %s)",
                [event_id, match_id, event_minute, player_id]
            )
            cursor.execute(
                "INSERT INTO injury_detail (event_id, injury_type, severity) VALUES (%s, %s, %s)",
                [event_id, injury_type, severity]
            )
            
            # Create player injury record
            cursor.execute(
                """INSERT INTO player_injury (injury_id, player_id, injury_type, severity, injury_date, 
                   estimated_recovery_days, remaining_recovery_days, status, match_id)
                   VALUES (%s, %s, %s, %s, (SELECT current_day FROM league LIMIT 1), %s, %s, 'injured', %s)""",
                [injury_id, player_id, injury_type, severity, recovery_days, recovery_days, match_id]
            )
        
        return {"event_id": event_id, "injury_id": injury_id, "message": "Injury recorded"}

    @staticmethod
    def end_match(match_id: str, ref_id: str):
        """End a match (change status to completed) and update player stats."""
        # Verify referee is assigned and match is in progress
        check_sql = "SELECT status, home_team_ID, away_team_ID, home_score, away_score, league_id FROM `match` WHERE match_id = %s AND referee_id = %s"
        result = execute_query(check_sql, [match_id, ref_id])
        
        if not result:
            raise ValueError("Match not found or not assigned to you")
        if result[0]['status'] != 'in_progress':
            raise ValueError("Only in-progress matches can be ended")
        
        match_data = result[0]
        
        with connection.cursor() as cursor:
            # Update match status
            cursor.execute("UPDATE `match` SET status = 'completed' WHERE match_id = %s", [match_id])
            
            # Update player season stats from this match
            # Goals
            cursor.execute("""
                UPDATE player_season_stats pss
                JOIN (
                    SELECT me.player_id, COUNT(*) as goals
                    FROM match_event me
                    WHERE me.match_id = %s AND me.event_type = 'goal'
                    GROUP BY me.player_id
                ) g ON pss.player_id = g.player_id
                SET pss.goals = pss.goals + g.goals
                WHERE pss.season = (SELECT season FROM `match` WHERE match_id = %s)
            """, [match_id, match_id])
            
            # Assists
            cursor.execute("""
                UPDATE player_season_stats pss
                JOIN (
                    SELECT gd.assist_player_id as player_id, COUNT(*) as assists
                    FROM match_event me
                    JOIN goal_detail gd ON gd.event_id = me.event_id
                    WHERE me.match_id = %s AND gd.assist_player_id IS NOT NULL
                    GROUP BY gd.assist_player_id
                ) a ON pss.player_id = a.player_id
                SET pss.assists = pss.assists + a.assists
                WHERE pss.season = (SELECT season FROM `match` WHERE match_id = %s)
            """, [match_id, match_id])
            
            # Yellow cards
            cursor.execute("""
                UPDATE player_season_stats pss
                JOIN (
                    SELECT me.player_id, COUNT(*) as yellows
                    FROM match_event me
                    JOIN card_detail cd ON cd.event_id = me.event_id
                    WHERE me.match_id = %s AND cd.card_type = 'Yellow'
                    GROUP BY me.player_id
                ) c ON pss.player_id = c.player_id
                SET pss.yellow_cards = pss.yellow_cards + c.yellows
                WHERE pss.season = (SELECT season FROM `match` WHERE match_id = %s)
            """, [match_id, match_id])
            
            # Red cards
            cursor.execute("""
                UPDATE player_season_stats pss
                JOIN (
                    SELECT me.player_id, COUNT(*) as reds
                    FROM match_event me
                    JOIN card_detail cd ON cd.event_id = me.event_id
                    WHERE me.match_id = %s AND cd.card_type IN ('Red', 'Yellow-Red')
                    GROUP BY me.player_id
                ) c ON pss.player_id = c.player_id
                SET pss.red_cards = pss.red_cards + c.reds
                WHERE pss.season = (SELECT season FROM `match` WHERE match_id = %s)
            """, [match_id, match_id])
            
            # Update matches played for all players in roster
            cursor.execute("""
                UPDATE player_season_stats pss
                JOIN match_roster mr ON mr.player_id = pss.player_id
                SET pss.matches_played = pss.matches_played + 1
                WHERE mr.match_id = %s
                  AND pss.season = (SELECT season FROM `match` WHERE match_id = %s)
            """, [match_id, match_id])
            
            # Reduce suspension matches for suspended players on teams that played
            cursor.execute("""
                UPDATE player_card_status pcs
                JOIN player_contract pc ON pc.player_id = pcs.player_id AND pc.status = 'active'
                SET pcs.suspension_matches = pcs.suspension_matches - 1
                WHERE pcs.is_suspended = TRUE 
                  AND pcs.suspension_matches > 0
                  AND pc.team_id IN (%s, %s)
            """, [match_data['home_team_ID'], match_data['away_team_ID']])
            
            # Clear suspension flag if no more suspension matches
            cursor.execute("""
                UPDATE player_card_status 
                SET is_suspended = FALSE 
                WHERE suspension_matches <= 0 AND is_suspended = TRUE
            """)
        
        return {
            "message": "Match ended",
            "match_id": match_id,
            "final_score": f"{match_data['home_score']} - {match_data['away_score']}"
        }

    @staticmethod
    def get_match_roster_players(match_id: str):
        """Get all players in the match roster for event recording."""
        sql = """
        SELECT
            mr.roster_id,
            mr.team_id,
            t.name AS team_name,
            mr.player_id,
            CONCAT(u.first_name, ' ', u.last_name) AS player_name,
            p.position
        FROM match_roster mr
        JOIN team t ON t.team_id = mr.team_id
        JOIN player p ON p.player_id = mr.player_id
        JOIN user u ON u.user_id = p.user_id
        WHERE mr.match_id = %s
        ORDER BY t.name, p.position
        """
        return execute_query(sql, [match_id])
