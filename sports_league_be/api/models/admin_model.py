import uuid
from api.utils.db_utils import execute_query
from django.db import connection
from datetime import date
import random


class AdminModel:
    """Model for Admin operations."""

    # ============================================
    # LEAGUE MANAGEMENT
    # ============================================

    @staticmethod
    def get_league(league_id: str):
        """Get league details."""
        sql = "SELECT * FROM league WHERE league_ID = %s"
        results = execute_query(sql, [league_id])
        return results[0] if results else None

    @staticmethod
    def get_system_date():
        """Get the global system date from app_state."""
        sql = "SELECT current_day, current_month, current_year FROM app_state WHERE id = 1"
        res = execute_query(sql)
        if res:
            return res[0]
        # fallback: return today's date
        from datetime import date
        today = date.today()
        return {'current_day': today.day, 'current_month': today.month, 'current_year': today.year}

    @staticmethod
    def get_season_for_league(league_id: str):
        """Return the latest season row for a league."""
        sql = "SELECT * FROM season WHERE league_ID = %s ORDER BY created_at DESC LIMIT 1"
        res = execute_query(sql, [league_id])
        return res[0] if res else None

    @staticmethod
    def get_all_leagues():
        """Get all leagues including team counts."""
        sql = """
            SELECT l.*,
                   (SELECT COUNT(*) FROM team t WHERE t.league_ID = l.league_ID) as team_count,
                   (SELECT s.is_transfer_window_open FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as is_transfer_window_open,
                   (SELECT s.is_started FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as is_started,
                   (SELECT s.is_finished FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as is_finished,
                   (SELECT s.start_day FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as start_day,
                   (SELECT s.start_month FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as start_month,
                   (SELECT s.start_year FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as start_year
            FROM league l
            ORDER BY l.name
        """
        return execute_query(sql)

    @staticmethod
    def get_current_day(league_id: str):
        """Get current day of the league."""
        # Use global system date as canonical current day
        system = AdminModel.get_system_date()
        # Also return week info from league if present
        sql = "SELECT current_week FROM league WHERE league_ID = %s"
        res = execute_query(sql, [league_id])
        cw = res[0] if res else {'current_week': 0}
        return {
            'current_day': system['current_day'],
            'current_month': system['current_month'],
            'current_year': system['current_year'],
            'current_week': cw.get('current_week', 0)
        }

    @staticmethod
    def advance_day(league_id: str):
        """
        Advance the league by one day.
        Rules:
        - Check all matches for current day have results (if any)
        - Check all rosters for next day matches are set
        """
        # Advance global system date and apply to all leagues
        system = AdminModel.get_system_date()
        current_day = system['current_day']
        current_month = system['current_month']
        current_year = system['current_year']

        # Check if today's matches have results
        today_matches = execute_query("""
            SELECT match_ID, status FROM `match`
            WHERE league_ID = %s AND match_day = %s AND match_month = %s AND match_year = %s
        """, [league_id, current_day, current_month, current_year])

        for match in today_matches:
            if match['status'] != 'completed':
                raise ValueError(f"Match {match['match_ID']} results not submitted yet")

        # Calculate next day
        from datetime import date, timedelta
        current_date = date(current_year, current_month, current_day)
        next_date = current_date + timedelta(days=1)

        # Check if next day matches have rosters
        next_day_matches = execute_query("""
            SELECT m.match_ID, m.home_team_ID, m.away_team_ID, m.home_lineup_submitted, m.away_lineup_submitted
            FROM `match` m
            WHERE m.league_ID = %s AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
        """, [league_id, next_date.day, next_date.month, next_date.year])

        for match in next_day_matches:
            if not match['home_lineup_submitted'] or not match['away_lineup_submitted']:
                raise ValueError(f"Match {match['match_ID']} lineups not submitted yet")

        # Update global app_state and set all league current_day to the new date
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO app_state (id, current_day, current_month, current_year)
                VALUES (1, %s, %s, %s)
                ON DUPLICATE KEY UPDATE current_day = VALUES(current_day), current_month = VALUES(current_month), current_year = VALUES(current_year)
            """, [next_date.day, next_date.month, next_date.year])

            cursor.execute("""
                UPDATE league SET current_day = %s, current_month = %s, current_year = %s
            """, [next_date.day, next_date.month, next_date.year])

        return {
            'previous_date': f"{current_year}-{current_month:02d}-{current_day:02d}",
            'new_date': f"{next_date.year}-{next_date.month:02d}-{next_date.day:02d}"
        }

    @staticmethod
    def start_league(league_id: str):
        """Start the league - generate fixtures."""
        league = AdminModel.get_league(league_id)
        if not league:
            raise ValueError("League not found")
        if league['is_started']:
            raise ValueError("League already started")

        # Get all teams in the league
        teams = execute_query(
            "SELECT team_ID, name FROM team WHERE league_ID = %s ORDER BY name",
            [league_id]
        )

        n = len(teams)
        if n < 2:
            raise ValueError("Need at least 2 teams to start a league")

        # Require even number of teams for scheduling (no byes)
        if n % 2 != 0:
            raise ValueError("Team count must be even to start the league")

        # Check there are enough referees for this league: at least half the number of teams
        referee_count = execute_query("SELECT COUNT(*) as c FROM referee WHERE league_ID = %s", [league_id])[0]['c']
        min_refs = n // 2
        if referee_count < min_refs:
            raise ValueError(f"Not enough referees in league: need at least {min_refs} for {n} teams")

        # Check all teams have coaches and medical staff
        for team in teams:
            coach = execute_query("SELECT user_ID FROM coach WHERE team_ID = %s", [team['team_ID']])
            if not coach:
                raise ValueError(f"Team {team['name']} has no coach")
            med = execute_query("SELECT user_ID FROM medical_staff WHERE team_ID = %s", [team['team_ID']])
            if not med:
                raise ValueError(f"Team {team['name']} has no medical staff")

        # Create list of matches: every pair plays twice (home and away)
        team_ids = [t['team_ID'] for t in teams]
        matches = []
        for i in range(n):
            for j in range(i+1, n):
                home = team_ids[i]
                away = team_ids[j]
                matches.append({'home': home, 'away': away})
                matches.append({'home': away, 'away': home})

        total_matches = len(matches)  # should be n*(n-1)

        # Dates: get season start date from season table
        season = AdminModel.get_season_for_league(league_id)
        if not season:
            raise ValueError('No season configured for this league')
        start_date = date(season['start_year'], season['start_month'], season['start_day'])
        current_date = start_date

        with connection.cursor() as cursor:
            # Insert matches sequentially, one per day starting from start_date + 1
            for idx, match in enumerate(matches, start=1):
                match_date = start_date + __import__('datetime').timedelta(days=idx)  # idx=1 -> day after start
                match_id = uuid.uuid4().hex[:8]
                cursor.execute("""
                    INSERT INTO `match` (match_ID, league_ID, home_team_ID, away_team_ID,
                                         match_day, match_month, match_year, match_week, status)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'scheduled')
                """, [match_id, league_id, match['home'], match['away'],
                      match_date.day, match_date.month, match_date.year, idx])
            # After schedule generation, set league date to the first (empty) day and mark not started
            # update league current date to start_date
            cursor.execute("""
                UPDATE league
                SET is_started = FALSE,
                    current_day = %s, current_month = %s, current_year = %s,
                    current_week = 0
                WHERE league_ID = %s
            """, [start_date.day, start_date.month, start_date.year, league_id])

            # mark season transfer window closed until admin opens it; ensure season flags reflect generated schedule
            cursor.execute("""
                UPDATE season SET is_transfer_window_open = FALSE, is_started = FALSE, is_finished = FALSE
                WHERE season_ID = %s
            """, [season['season_ID']])

        return {'message': 'Schedule generated. Assign first-day referees to start the season.', 'total_matches': total_matches}

    @staticmethod
    def _generate_round_robin(teams):
        """Generate round-robin tournament fixtures."""
        if len(teams) % 2:
            teams.append(None)  # Add bye

        n = len(teams)
        fixtures = []

        for round_num in range(n - 1):
            round_matches = []
            for i in range(n // 2):
                home = teams[i]
                away = teams[n - 1 - i]
                if home and away:
                    # Alternate home/away each round
                    if round_num % 2:
                        round_matches.append({'home': away, 'away': home})
                    else:
                        round_matches.append({'home': home, 'away': away})
            fixtures.append(round_matches)
            # Rotate teams, keeping first team fixed
            teams = [teams[0]] + [teams[-1]] + teams[1:-1]

        return fixtures

    # ============================================
    # FIXTURE MANAGEMENT
    # ============================================

    @staticmethod
    def get_fixtures(league_id: str):
        """Get all fixtures for a league."""
        sql = """
            SELECT 
                m.match_ID, m.match_week, m.match_day, m.match_month, m.match_year,
                m.home_score, m.away_score, m.status,
                m.home_team_ID, ht.name as home_team_name,
                m.away_team_ID, at.name as away_team_name,
                m.referee_ID, u.user_name as referee_name,
                s.name as stadium_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN referee r ON m.referee_ID = r.user_ID
            LEFT JOIN user u ON r.user_ID = u.user_ID
            LEFT JOIN stadium s ON m.stadium_ID = s.stadium_ID
            WHERE m.league_ID = %s
            ORDER BY m.match_year, m.match_month, m.match_day, m.match_week
        """
        return execute_query(sql, [league_id])

    @staticmethod
    def get_match_detail(match_id: str):
        """Get detailed match info including events."""
        match_sql = """
            SELECT 
                m.*, 
                ht.name as home_team_name, at.name as away_team_name,
                u.user_name as referee_name,
                s.name as stadium_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN referee r ON m.referee_ID = r.user_ID
            LEFT JOIN user u ON r.user_ID = u.user_ID
            LEFT JOIN stadium s ON m.stadium_ID = s.stadium_ID
            WHERE m.match_ID = %s
        """
        events_sql = """
            SELECT me.*, u.user_name as player_name
            FROM match_event me
            JOIN user u ON me.player_ID = u.user_ID
            WHERE me.match_ID = %s
            ORDER BY me.event_minute
        """
        roster_sql = """
            SELECT mr.*, u.user_name as player_name, p.position,
                   t.name as team_name
            FROM match_roster mr
            JOIN user u ON mr.player_ID = u.user_ID
            JOIN player p ON mr.player_ID = p.user_ID
            JOIN team t ON mr.team_ID = t.team_ID
            WHERE mr.match_ID = %s
        """

        match = execute_query(match_sql, [match_id])
        events = execute_query(events_sql, [match_id])
        roster = execute_query(roster_sql, [match_id])

        return {
            'match': match[0] if match else None,
            'events': events,
            'roster': roster
        }

    # ============================================
    # REFEREE ASSIGNMENT
    # ============================================

    @staticmethod
    def get_referees(league_id: str):
        """Get all referees for a league."""
        sql = """
            SELECT r.user_ID, u.user_name, r.licence_no, r.managed_matches, r.years_of_experience
            FROM referee r
            JOIN user u ON r.user_ID = u.user_ID
            WHERE r.league_ID = %s AND u.is_deleted = FALSE
            ORDER BY u.user_name
        """
        return execute_query(sql, [league_id])

    @staticmethod
    def get_all_referees():
        """Get all referees across leagues."""
        sql = """
            SELECT r.user_ID, u.user_name, r.licence_no, r.managed_matches, r.years_of_experience, r.league_ID
            FROM referee r
            JOIN user u ON r.user_ID = u.user_ID
            WHERE u.is_deleted = FALSE
            ORDER BY r.league_ID, u.user_name
        """
        return execute_query(sql)

    @staticmethod
    def assign_referee(match_id: str, referee_id: str):
        """Assign a referee to a match. Check referee is not already assigned to another match on same day."""
        # Get match date
        match = execute_query(
            "SELECT match_day, match_month, match_year, league_ID FROM `match` WHERE match_ID = %s",
            [match_id]
        )
        if not match:
            raise ValueError("Match not found")

        match = match[0]

        # Check referee belongs to this league
        referee = execute_query(
            "SELECT league_ID FROM referee WHERE user_ID = %s",
            [referee_id]
        )
        if not referee or referee[0]['league_ID'] != match['league_ID']:
            raise ValueError("Referee not found or not in this league")

        # Check referee is not assigned to another match on the same day
        existing = execute_query("""
            SELECT match_ID FROM `match` 
            WHERE referee_ID = %s AND match_day = %s AND match_month = %s AND match_year = %s
            AND match_ID != %s
        """, [referee_id, match['match_day'], match['match_month'], match['match_year'], match_id])

        if existing:
            raise ValueError("Referee already assigned to another match on this day")

        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE `match` SET referee_ID = %s WHERE match_ID = %s",
                [referee_id, match_id]
            )

        return {'message': 'Referee assigned'}

    # ============================================
    # STANDINGS & STATISTICS
    # ============================================

    @staticmethod
    def get_standings(league_id: str):
        """Get league standings."""
        sql = """
            SELECT * FROM league_standings 
            WHERE league_ID = %s 
            ORDER BY points DESC, goal_difference DESC, goals_for DESC
        """
        return execute_query(sql, [league_id])

    @staticmethod
    def get_teams(league_id: str):
        """Get all teams in a league with their squad."""
        sql = """
            SELECT 
                t.team_ID, t.name, t.budget,
                c.user_ID as coach_id, uc.user_name as coach_name,
                ms.user_ID as medical_id, um.user_name as medical_staff_name
            FROM team t
            LEFT JOIN coach c ON t.team_ID = c.team_ID
            LEFT JOIN user uc ON c.user_ID = uc.user_ID
            LEFT JOIN medical_staff ms ON t.team_ID = ms.team_ID
            LEFT JOIN user um ON ms.user_ID = um.user_ID
            WHERE t.league_ID = %s
            ORDER BY t.name
        """
        teams = execute_query(sql, [league_id])

        # Get squad for each team
        for team in teams:
            squad_sql = """
                SELECT 
                    p.user_ID, u.user_name, p.position, p.overall_rating,
                    pc.jersey_number, pc.wage, pc.contract_end_date,
                    CASE 
                        WHEN pi.injury_ID IS NOT NULL AND pi.is_recovered = FALSE THEN 'injured'
                        WHEN pcs.suspension_matches_remaining > 0 THEN 'suspended'
                        ELSE 'available'
                    END as status
                FROM player_contract pc
                JOIN player p ON pc.player_ID = p.user_ID
                JOIN user u ON p.user_ID = u.user_ID
                LEFT JOIN player_injury pi ON p.user_ID = pi.player_ID AND pi.is_recovered = FALSE
                LEFT JOIN player_card_status pcs ON p.user_ID = pcs.player_ID AND pcs.suspension_matches_remaining > 0
                WHERE pc.team_ID = %s AND pc.is_active = TRUE
                ORDER BY pc.jersey_number
            """
            team['squad'] = execute_query(squad_sql, [team['team_ID']])

        # Normalize keys expected by frontend
        for team in teams:
            team['has_coach'] = bool(team.get('coach_id'))
            team['has_medical'] = bool(team.get('medical_id'))
            # ensure frontend-friendly name keys exist
            if 'coach_name' not in team:
                team['coach_name'] = None
            if 'medical_staff_name' not in team:
                # if older key medical_name exists, map it
                team['medical_staff_name'] = team.get('medical_name') if team.get('medical_name') else None

        return teams

    @staticmethod
    def get_player_card_history(player_id: str):
        """Get card history for a player."""
        sql = """
            SELECT 
                me.event_ID, me.match_ID, me.event_type, me.event_minute,
                cd.is_second_yellow, cd.reason,
                CONCAT(m.match_year, '-', LPAD(m.match_month, 2, '0'), '-', LPAD(m.match_day, 2, '0')) as match_date,
                ht.name as home_team, at.name as away_team
            FROM match_event me
            JOIN card_detail cd ON me.event_ID = cd.event_ID
            JOIN `match` m ON me.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE me.player_ID = %s AND me.event_type IN ('yellow_card', 'red_card')
            ORDER BY m.match_year DESC, m.match_month DESC, m.match_day DESC
        """
        return execute_query(sql, [player_id])

    @staticmethod
    def get_player_injury_history(player_id: str):
        """Get injury history for a player."""
        sql = """
            SELECT 
                pi.injury_ID, pi.severity, pi.body_part,
                pi.injury_date, pi.expected_recovery_date, pi.actual_recovery_date,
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

    # ============================================
    # TRANSFER WINDOW MANAGEMENT
    # ============================================

    @staticmethod
    def open_transfer_window(league_id: str):
        """Open the transfer window."""
        # Find latest season for this league and open its transfer window
        season = AdminModel.get_season_for_league(league_id)
        if not season:
            raise ValueError('No season configured for this league')
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE season SET is_transfer_window_open = TRUE WHERE season_ID = %s",
                [season['season_ID']]
            )
        return {'message': 'Transfer window opened for current season'}

    @staticmethod
    def close_transfer_window(league_id: str):
        """Close the transfer window."""
        season = AdminModel.get_season_for_league(league_id)
        if not season:
            raise ValueError('No season configured for this league')
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE season SET is_transfer_window_open = FALSE WHERE season_ID = %s",
                [season['season_ID']]
            )
        return {'message': 'Transfer window closed for current season'}

    @staticmethod
    def advance_all_leagues():
        """
        Advance all leagues by one day simultaneously.
        All leagues must meet conditions before advancing.
        Returns detailed status for each league.
        """
        leagues = AdminModel.get_all_leagues()
        if not leagues:
            raise ValueError("No leagues found")

        results = []
        all_ready = True

        # First check all leagues
        for league in leagues:
            league_id = league['league_ID']
            league_name = league['name']
            current_day = league['current_day']
            current_month = league['current_month']
            current_year = league['current_year']

            # Check today's matches
            today_matches = execute_query("""
                SELECT match_ID, status FROM `match`
                WHERE league_ID = %s AND match_day = %s AND match_month = %s AND match_year = %s
            """, [league_id, current_day, current_month, current_year])

            not_completed = [m for m in today_matches if m['status'] != 'completed']

            # Calculate next day
            from datetime import date, timedelta
            current_date = date(current_year, current_month, current_day)
            next_date = current_date + timedelta(days=1)

            # Check next day lineups
            next_day_matches = execute_query("""
                SELECT m.match_ID, m.home_lineup_submitted, m.away_lineup_submitted
                FROM `match` m
                WHERE m.league_ID = %s AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
            """, [league_id, next_date.day, next_date.month, next_date.year])

            missing_lineups = [m for m in next_day_matches 
                              if not m['home_lineup_submitted'] or not m['away_lineup_submitted']]

            status = {
                'league_id': league_id,
                'league_name': league_name,
                'current_date': f"{current_year}-{current_month:02d}-{current_day:02d}",
                'ready': len(not_completed) == 0 and len(missing_lineups) == 0,
                'issues': []
            }

            if not_completed:
                status['issues'].append(f"{len(not_completed)} match(es) not completed")
                all_ready = False
            if missing_lineups:
                status['issues'].append(f"{len(missing_lineups)} match(es) missing lineups for tomorrow")
                all_ready = False

            results.append(status)

        if not all_ready:
            return {
                'success': False,
                'message': 'Not all leagues are ready to advance',
                'leagues': results
            }

        # All ready - advance all leagues
        from datetime import date, timedelta
        for league in leagues:
            league_id = league['league_ID']
            current_date = date(league['current_year'], league['current_month'], league['current_day'])
            next_date = current_date + timedelta(days=1)

            with connection.cursor() as cursor:
                cursor.execute("""
                    UPDATE league 
                    SET current_day = %s, current_month = %s, current_year = %s
                    WHERE league_ID = %s
                """, [next_date.day, next_date.month, next_date.year, league_id])

        return {
            'success': True,
            'message': 'All leagues advanced',
            'leagues': results
        }

    @staticmethod
    def create_league(name: str, season: str, start_day: int, start_month: int, start_year: int):
        """Create a new league and initial season."""
        league_id = 'L' + uuid.uuid4().hex[:7].upper()

        system = AdminModel.get_system_date()

        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO league 
                (league_ID, name, season, current_day, current_month, current_year, 
                 current_week, is_started, created_at, updated_at)
                VALUES (%s, %s, %s, %s, %s, %s, 0, FALSE, NOW(), NOW())
            """, [league_id, name, season, system['current_day'], system['current_month'], system['current_year']])

            # create initial season row linked to this league
            season_id = 'SEA_' + league_id + '_' + str(start_year)
            cursor.execute("""
                INSERT INTO season
                (season_ID, league_ID, season, start_day, start_month, start_year, is_transfer_window_open, is_started, is_finished, created_at)
                VALUES (%s, %s, %s, %s, %s, %s, FALSE, FALSE, FALSE, NOW())
            """, [season_id, league_id, season, start_day, start_month, start_year])

        return league_id

    @staticmethod
    def create_team(name: str, league_id: str, budget: float = 5000000):
        """Create a new team in a league."""
        team_id = 'T' + uuid.uuid4().hex[:7].upper()

        # Get stadium (create if needed)
        stadium = execute_query("SELECT stadium_ID FROM stadium WHERE team_ID IS NULL LIMIT 1")
        stadium_id = None
        if stadium:
            stadium_id = stadium[0]['stadium_ID']
        else:
            stadium_id = 'S' + uuid.uuid4().hex[:7].upper()
            with connection.cursor() as cursor:
                cursor.execute("""
                    INSERT INTO stadium (stadium_ID, name, capacity, team_ID)
                    VALUES (%s, %s, %s, %s)
                """, [stadium_id, f"{name} Stadium", 30000, team_id])

        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO team 
                (team_ID, name, budget, league_ID, stadium_ID, created_at)
                VALUES (%s, %s, %s, %s, %s, NOW())
            """, [team_id, name, budget, league_id, stadium_id])

            # Create league standings entry
            cursor.execute("""
                INSERT INTO league_standings 
                (team_ID, league_ID, season, matches_played, wins, draws, losses, 
                 goals_for, goals_against, goal_difference, points)
                VALUES (%s, %s, (SELECT season FROM league WHERE league_ID = %s), 
                        0, 0, 0, 0, 0, 0, 0, 0)
            """, [team_id, league_id, league_id])

        return team_id

