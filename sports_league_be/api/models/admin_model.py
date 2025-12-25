"""
Admin Model
Handles all admin operations: leagues, teams, seasons, time management, referee assignments.
"""
import uuid
import random
from datetime import date, timedelta
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection, transaction


class AdminModel(BaseModel):
    """Model for admin operations."""
    
    # =====================================================
    # SYSTEM DATE MANAGEMENT
    # =====================================================
    
    @staticmethod
    def get_app_state():
        """Get the current app state including system date."""
        return AdminModel.get_system_date()
    
    @staticmethod
    @transaction.atomic
    def advance_day(force: bool = False):
        """
        Advance the system date by one day.
        
        Requirements before advancing:
        1. All today's matches must be finalized (completed)
        2. All referees must be assigned for ALL matches in the season (checked only on season start day)
        3. All tomorrow's matches must have lineups submitted by coaches
        
        Args:
            force: If True, skip all checks and just advance the date
        """
        sys_date = AdminModel.get_system_date()
        current = date(sys_date['year'], sys_date['month'], sys_date['day'])
        tomorrow = current + timedelta(days=1)
        
        errors = []
        warnings = []
        
        if not force:
            # Check all started seasons
            started_seasons = execute_query("""
                SELECT s.season_ID, s.league_ID, s.start_day, s.start_month, s.start_year, l.name as league_name
                FROM season s
                JOIN league l ON s.league_ID = l.league_ID
                WHERE s.is_started = TRUE AND s.is_finished = FALSE
            """) or []
            
            for season in started_seasons:
                season_id = season['season_ID']
                league_name = season['league_name']
                season_start = date(season['start_year'], season['start_month'], season['start_day'])
                
                # Check 1: Today's matches must be finalized by referee
                unfinalized_today = execute_query("""
                    SELECT m.match_ID, ht.name as home_team_name, at.name as away_team_name
                    FROM `match` m
                    JOIN team ht ON m.home_team_ID = ht.team_ID
                    JOIN team at ON m.away_team_ID = at.team_ID
                    WHERE m.season_ID = %s 
                      AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
                      AND m.status != 'completed'
                """, [season_id, current.day, current.month, current.year]) or []
                
                if unfinalized_today:
                    for match in unfinalized_today:
                        errors.append(f"{league_name}: Match {match['home_team_name']} vs {match['away_team_name']} not finalized")
                
                # Check 2: On season start day, ALL matches must have referees assigned
                if current == season_start:
                    matches_without_referee = execute_query("""
                        SELECT m.match_ID, ht.name as home_team_name, at.name as away_team_name,
                               m.match_day, m.match_month, m.match_year
                        FROM `match` m
                        JOIN team ht ON m.home_team_ID = ht.team_ID
                        JOIN team at ON m.away_team_ID = at.team_ID
                        WHERE m.season_ID = %s AND m.referee_ID IS NULL
                    """, [season_id]) or []
                    
                    if matches_without_referee:
                        for match in matches_without_referee:
                            errors.append(f"{league_name}: Match {match['home_team_name']} vs {match['away_team_name']} on {match['match_year']}-{match['match_month']:02d}-{match['match_day']:02d} has no referee assigned")
                
                # Check 3: ALL tomorrow's matches must have lineups submitted
                tomorrows_matches = execute_query("""
                    SELECT match_ID, home_team_ID, away_team_ID,
                           home_lineup_submitted, away_lineup_submitted,
                           ht.name as home_team_name, at.name as away_team_name
                    FROM `match` m
                    JOIN team ht ON m.home_team_ID = ht.team_ID
                    JOIN team at ON m.away_team_ID = at.team_ID
                    WHERE m.season_ID = %s
                      AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
                """, [season_id, tomorrow.day, tomorrow.month, tomorrow.year]) or []
                
                for match in tomorrows_matches:
                    if not match['home_lineup_submitted']:
                        errors.append(f"{league_name}: {match['home_team_name']} has not submitted lineup for tomorrow's match")
                    if not match['away_lineup_submitted']:
                        errors.append(f"{league_name}: {match['away_team_name']} has not submitted lineup for tomorrow's match")
            
            # Check 4: All active injuries must have medical details filled
            injuries_without_details = execute_query("""
                SELECT i.injury_ID, u.user_name as player_name, t.name as team_name
                FROM injury i
                JOIN player p ON i.player_ID = p.player_ID
                JOIN user u ON p.user_ID = u.user_ID
                JOIN team t ON i.team_ID = t.team_ID
                JOIN season s ON t.league_ID = s.league_ID
                WHERE i.status = 'active' 
                  AND i.medical_details_filled = FALSE
                  AND s.season_ID = %s
            """, [season_id]) or []
            
            for injury in injuries_without_details:
                errors.append(f"{league_name}: Injured player \"{injury['player_name']}\" ({injury['team_name']}) does not have medical records from medics")
        
        if errors and not force:
            return {'success': False, 'errors': errors, 'warnings': warnings, 'can_force': True}, None
        
        # All checks passed - advance the date
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE app_state 
                SET current_day = %s, current_month = %s, current_year = %s
                WHERE id = 1
            """, [tomorrow.day, tomorrow.month, tomorrow.year])
            
            # Expire medical approval requests for today
            cursor.execute("""
                UPDATE medical_approval_request mar
                JOIN `match` m ON mar.match_ID = m.match_ID
                SET mar.status = 'expired'
                WHERE mar.status = 'pending'
                  AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
            """, [current.day, current.month, current.year])
            
            # NOTE: Training attendance is now handled by database trigger
            # (trg_check_training_deadlines in triggers.sql)
            # The trigger automatically marks:
            # - invited -> no_response + attended=FALSE when deadline passes
            # - accepted -> attended=TRUE when training day passes
            # - declined -> attended=FALSE when training day passes
            # - training status -> 'completed' when training day passes
            
            # Check and expire contracts
            AdminModel._check_expired_contracts(cursor, tomorrow)
            
            # Check and clear player suspensions (red card = 1 match ban)
            AdminModel._clear_suspensions_after_match(cursor, current)
            
            # Check and auto-recover injured players whose recovery date has passed
            AdminModel._auto_recover_injured_players(cursor, tomorrow)
            
            # Check and finish seasons automatically if all matches completed
            AdminModel._auto_finish_seasons(cursor, current)
        
        return {
            'success': True,
            'previous_date': f"{current.year}-{current.month:02d}-{current.day:02d}",
            'new_date': f"{tomorrow.year}-{tomorrow.month:02d}-{tomorrow.day:02d}"
        }, None
    
    @staticmethod
    def _check_expired_contracts(cursor, current_date):
        """Check and handle expired contracts."""
        # Find expired contracts
        expired = execute_query("""
            SELECT pc.contract_ID, pc.player_ID, pc.team_ID, p.market_value
            FROM player_contract pc
            JOIN player p ON pc.player_ID = p.player_ID
            WHERE pc.is_active = TRUE
              AND (pc.end_year < %s 
                   OR (pc.end_year = %s AND pc.end_month < %s)
                   OR (pc.end_year = %s AND pc.end_month = %s AND pc.end_day < %s))
        """, [current_date.year, current_date.year, current_date.month, 
              current_date.year, current_date.month, current_date.day])
        
        for contract in expired:
            # Deactivate contract
            cursor.execute("UPDATE player_contract SET is_active = FALSE WHERE contract_ID = %s", 
                          [contract['contract_ID']])
            # Remove player from team
            cursor.execute("UPDATE player SET team_ID = NULL WHERE player_ID = %s", 
                          [contract['player_ID']])
            # Auto-list on market as free agent
            listing_id = f"LST{uuid.uuid4().hex[:8].upper()}"
            cursor.execute("""
                INSERT INTO market_listing (listing_ID, player_ID, listing_type, asking_price, is_active, listed_day, listed_month, listed_year)
                VALUES (%s, %s, 'free_agent', %s, TRUE, %s, %s, %s)
            """, [listing_id, contract['player_ID'], contract['market_value'],
                  current_date.day, current_date.month, current_date.year])
    
    @staticmethod
    def _clear_suspensions_after_match(cursor, match_date):
        """
        Clear player suspensions after they miss one match.
        
        Logic:
        - Find all suspended players
        - For each player, check if their team had a completed match on the given date
        - If yes, player served their suspension by missing that match
        - Clear the suspension
        
        This function should be called BEFORE advancing the day, checking TODAY's completed matches.
        """
        cursor.execute("""
            UPDATE player p
            SET p.is_suspended = FALSE
            WHERE p.is_suspended = TRUE
              AND EXISTS (
                  SELECT 1 FROM sports_league.match m
                  WHERE (m.home_team_ID = p.team_ID OR m.away_team_ID = p.team_ID)
                    AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
                    AND m.status = 'completed'
              )
              AND p.player_ID NOT IN (
                  SELECT DISTINCT me.player_ID
                  FROM sports_league.match m
                  JOIN match_event me ON me.match_ID = m.match_ID
                  WHERE m.match_day = %s AND m.match_month = %s AND m.match_year = %s
                    AND m.status = 'completed'
                    AND me.event_type = 'red_card'
                    AND me.player_ID IS NOT NULL
              )
        """, [match_date.day, match_date.month, match_date.year,
              match_date.day, match_date.month, match_date.year])
    
    @staticmethod
    def _auto_recover_injured_players(cursor, current_date):
        """
        Auto-recover injured players whose recovery date has been reached or passed.
        Updates both the player table (is_injured flag) and injury table (status).
        """
        # Find all injured players whose recovery date is on or before current_date
        cursor.execute("""
            UPDATE player p
            SET p.is_injured = FALSE, 
                p.injury_description = NULL,
                p.injury_recovery_day = NULL,
                p.injury_recovery_month = NULL,
                p.injury_recovery_year = NULL
            WHERE p.is_injured = TRUE
              AND p.injury_recovery_year IS NOT NULL
              AND (
                  p.injury_recovery_year < %s OR
                  (p.injury_recovery_year = %s AND p.injury_recovery_month < %s) OR
                  (p.injury_recovery_year = %s AND p.injury_recovery_month = %s AND p.injury_recovery_day <= %s)
              )
        """, [current_date.year, current_date.year, current_date.month,
              current_date.year, current_date.month, current_date.day])
        
        # Also update the injury table to mark injuries as 'recovered'
        cursor.execute("""
            UPDATE injury i
            SET i.status = 'recovered',
                i.actual_recovery_day = %s,
                i.actual_recovery_month = %s,
                i.actual_recovery_year = %s
            WHERE i.status = 'active'
              AND i.recovery_year IS NOT NULL
              AND (
                  i.recovery_year < %s OR
                  (i.recovery_year = %s AND i.recovery_month < %s) OR
                  (i.recovery_year = %s AND i.recovery_month = %s AND i.recovery_day <= %s)
              )
        """, [current_date.day, current_date.month, current_date.year,
              current_date.year, current_date.year, current_date.month,
              current_date.year, current_date.month, current_date.day])
    
    @staticmethod
    def _auto_finish_seasons(cursor, current_date):
        """
        Automatically finish seasons where all matches are completed.
        Called during advance_day to check if any season should be marked as finished.
        """
        # Find all active seasons (started but not finished)
        cursor.execute("""
            SELECT s.season_ID, s.league_ID
            FROM season s
            WHERE s.is_started = TRUE AND s.is_finished = FALSE
        """)
        active_seasons = cursor.fetchall()
        
        for season_row in active_seasons:
            season_id = season_row[0]
            
            # Check if all matches in this season are completed
            cursor.execute("""
                SELECT COUNT(*) as incomplete_count
                FROM `match`
                WHERE season_ID = %s AND status != 'completed'
            """, [season_id])
            result = cursor.fetchone()
            incomplete_count = result[0] if result else 0
            
            # If no incomplete matches, mark season as finished
            if incomplete_count == 0:
                cursor.execute("""
                    UPDATE season
                    SET is_finished = TRUE,
                        end_day = %s,
                        end_month = %s,
                        end_year = %s
                    WHERE season_ID = %s
                """, [current_date.day, current_date.month, current_date.year, season_id])
    
    # =====================================================
    # LEAGUE MANAGEMENT
    # =====================================================
    
    @staticmethod
    def create_league(name: str, country: str, season_budget_increase: float = 1000000.00):
        """Create a new league with current system date and automatically start first season."""
        sys_date = AdminModel.get_system_date()
        league_id = f"LIG{uuid.uuid4().hex[:6].upper()}"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO league (league_ID, name, country, season_budget_increase, 
                                   created_day, created_month, created_year)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, [league_id, name, country, season_budget_increase,
                  sys_date['day'], sys_date['month'], sys_date['year']])
            
            # Create first season (NOT started - admin will start it after adding teams)
            season_id = f"SEA_{league_id}_1"
            cursor.execute("""
                INSERT INTO season (season_ID, league_ID, season_number, is_started, is_finished)
                VALUES (%s, %s, 1, FALSE, FALSE)
            """, [season_id, league_id])
        
        return {
            'league': {
                'league_ID': league_id,
                'name': name,
                'country': country
            },
            'season_ID': season_id
        }, None
    
    @staticmethod
    def get_all_leagues():
        """Get all leagues with their current season info."""
        return execute_query("""
            SELECT l.*,
                   (SELECT COUNT(*) FROM team WHERE league_ID = l.league_ID) as team_count,
                   (SELECT COUNT(*) FROM referee WHERE league_ID = l.league_ID) as referee_count,
                   s.season_ID, s.season_number, s.is_started, s.is_finished,
                   s.start_day, s.start_month, s.start_year
            FROM league l
            LEFT JOIN season s ON l.league_ID = s.league_ID 
                AND s.season_number = (SELECT MAX(season_number) FROM season WHERE league_ID = l.league_ID)
            ORDER BY l.name
        """)
    
    @staticmethod
    def get_league(league_id: str):
        """Get league details."""
        return execute_query("SELECT * FROM league WHERE league_ID = %s", [league_id], fetch_one=True)
    
    # =====================================================
    # TEAM MANAGEMENT
    # =====================================================
    
    @staticmethod
    def create_team(name: str, league_id: str, budget: float = 10000000.00,
                   stadium_name: str = None, stadium_city: str = None, stadium_capacity: int = 50000):
        """Create a new team in a league."""
        # Check league exists
        league = AdminModel.get_league(league_id)
        if not league:
            return None, "League not found"
        
        # Check if season already started
        current_season = execute_query("""
            SELECT * FROM season WHERE league_ID = %s ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if current_season and current_season['is_started'] and not current_season['is_finished']:
            return None, "Cannot add team while season is in progress"
        
        team_id = f"TEAM{uuid.uuid4().hex[:6].upper()}"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO team (team_ID, league_ID, name, budget, stadium_name, stadium_city, stadium_capacity)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, [team_id, league_id, name, budget, stadium_name, stadium_city, stadium_capacity])
        
        return {'team_ID': team_id}, None
    
    @staticmethod
    def get_teams(league_id: str):
        """Get all teams in a league with player/staff counts."""
        return execute_query("""
            SELECT t.*,
                   (SELECT COUNT(*) FROM player WHERE team_ID = t.team_ID) as player_count,
                   (SELECT c.coach_ID FROM coach c WHERE c.team_ID = t.team_ID) as coach_id,
                   (SELECT u.user_name FROM coach c JOIN user u ON c.user_ID = u.user_ID WHERE c.team_ID = t.team_ID) as coach_name,
                   (SELECT m.medical_staff_ID FROM medical_staff m WHERE m.team_ID = t.team_ID) as medical_staff_id,
                   (SELECT u.user_name FROM medical_staff m JOIN user u ON m.user_ID = u.user_ID WHERE m.team_ID = t.team_ID) as medical_staff_name
            FROM team t
            WHERE t.league_ID = %s
            ORDER BY t.name
        """, [league_id])
    
    # =====================================================
    # SEASON MANAGEMENT
    # =====================================================
    
    @staticmethod
    def check_season_start_conditions(league_id: str):
        """
        Check if a season can be started.
        
        Requirements:
        1. Even number of teams
        2. Every team has a coach
        3. Every team has medical staff
        4. Every team has at least 6 players
        5. League has at least (team_count / 2) referees
        """
        errors = []
        
        # Get teams
        teams = execute_query("SELECT team_ID, name FROM team WHERE league_ID = %s", [league_id])
        team_count = len(teams)
        
        if team_count < 2:
            errors.append("Need at least 2 teams to start a season")
            return {'can_start': False, 'errors': errors, 'team_count': team_count}
        
        if team_count % 2 != 0:
            errors.append(f"Need even number of teams (current: {team_count})")
        
        # Check each team
        for team in teams:
            team_id = team['team_ID']
            team_name = team['name']
            
            # Check coach
            coach = execute_query("SELECT coach_ID FROM coach WHERE team_ID = %s", [team_id], fetch_one=True)
            if not coach:
                errors.append(f"{team_name} has no coach")
            
            # Check medical staff
            med = execute_query("SELECT medical_staff_ID FROM medical_staff WHERE team_ID = %s", [team_id], fetch_one=True)
            if not med:
                errors.append(f"{team_name} has no medical staff")
            
            # Check player count
            player_count = execute_query("SELECT COUNT(*) as c FROM player WHERE team_ID = %s", [team_id], fetch_one=True)['c']
            if player_count < 6:
                errors.append(f"{team_name} has only {player_count} players (need at least 6)")
        
        # Check referee count
        referee_count = execute_query("SELECT COUNT(*) as c FROM referee WHERE league_ID = %s", [league_id], fetch_one=True)['c']
        min_referees = team_count // 2
        if referee_count < min_referees:
            errors.append(f"Need at least {min_referees} referees (current: {referee_count})")
        
        return {
            'can_start': len(errors) == 0,
            'errors': errors,
            'team_count': team_count,
            'referee_count': referee_count,
            'min_referees': min_referees
        }
    
    @staticmethod
    def start_season(league_id: str):
        """
        Start a new season for a league.
        Generates all match fixtures.
        """
        # Check conditions
        check = AdminModel.check_season_start_conditions(league_id)
        if not check['can_start']:
            return None, check['errors']
        
        # Get current season
        current_season = execute_query("""
            SELECT * FROM season WHERE league_ID = %s ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if current_season:
            # Check if there's already an active season
            if current_season['is_started'] and not current_season['is_finished']:
                return None, ["A season is already in progress. Finish or cancel it first."]
            # Create next season
            new_season_num = current_season['season_number'] + 1
        else:
            # No season exists, create first season
            new_season_num = 1
        
        season_id = f"SEA_{league_id}_{new_season_num}"
        
        # Get system date
        sys_date = AdminModel.get_system_date()
        start_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        # Insert new season into database
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO season (season_ID, league_ID, season_number, is_started, is_finished,
                                   start_day, start_month, start_year)
                VALUES (%s, %s, %s, TRUE, FALSE, %s, %s, %s)
            """, [season_id, league_id, new_season_num, sys_date['day'], sys_date['month'], sys_date['year']])
        
        # Get all teams
        teams = execute_query("SELECT team_ID FROM team WHERE league_ID = %s", [league_id])
        team_ids = [t['team_ID'] for t in teams]
        n = len(team_ids)
        
        # Generate round-robin fixtures (each team plays every other team twice: home and away)
        matches = []
        for i in range(n):
            for j in range(n):
                if i != j:
                    matches.append({'home': team_ids[i], 'away': team_ids[j]})
        
        # Schedule matches: each team plays max 1 match per week
        # We need to distribute matches across weeks
        total_matches = len(matches)  # n * (n-1) matches
        matches_per_week = n // 2  # Maximum matches per week (each team plays once)
        
        # Simple scheduling: assign matches to weeks ensuring no team plays twice in same week
        scheduled_matches = []
        week = 1
        remaining = matches.copy()
        
        while remaining:
            week_matches = []
            teams_playing_this_week = set()
            
            for match in remaining[:]:
                if match['home'] not in teams_playing_this_week and match['away'] not in teams_playing_this_week:
                    week_matches.append(match)
                    teams_playing_this_week.add(match['home'])
                    teams_playing_this_week.add(match['away'])
                    remaining.remove(match)
                    
                    if len(week_matches) >= matches_per_week:
                        break
            
            for match in week_matches:
                scheduled_matches.append({**match, 'week': week})
            
            week += 1
        
        # Insert matches into database
        # Weeks span 7 days each (zero-based offset from start_date):
        # Week 1 => start_date + 0..6 days, Week 2 => start_date + 7..13 days, etc.
        # Matches can be played on any day within their week range and multiple matches
        # may occur on the same calendar day.
        from collections import defaultdict

        # Group scheduled matches by week so we can assign per-week day offsets
        weeks_map = defaultdict(list)
        for m in scheduled_matches:
            weeks_map[m['week']].append(m)

        with connection.cursor() as cursor:
            # Update season as started
            cursor.execute("""
                UPDATE season 
                SET is_started = TRUE, start_day = %s, start_month = %s, start_year = %s
                WHERE season_ID = %s
            """, [start_date.day, start_date.month, start_date.year, season_id])
            
            # Insert matches grouped by week and assign a day offset within each week.
            # Use a per-week index so matches are distributed within their correct week
            # range. We keep the assignment simple: for the i-th match in a week,
            # place it on (start_date + (week-1)*7 + (i % 7)) so multiple matches
            # may share the same calendar day if more than 7 matches in a week.
            # IMPORTANT: start_date is day 1 (today/system day), no matches on day 1
            # Week 1 matches: days 2-8, Week 2 matches: days 9-15, and so on
            for week_num in sorted(weeks_map.keys()):
                week_list = weeks_map[week_num]
                # For each match in the week, choose a random day within the week's 0..6 range.
                # We allow multiple matches on the same calendar day (random with replacement).
                for i, match in enumerate(week_list):
                    # Zero-based day offset within season from start_date
                    day_within_week = random.randint(0, 6)
                    # Add 1 to ensure matches start from day 2 (tomorrow) onwards
                    # Week 1: days 2-8, Week 2: days 9-15, etc.
                    absolute_day_offset = (week_num - 1) * 7 + day_within_week + 1
                    match_date = start_date + timedelta(days=absolute_day_offset)
                    match_id = f"MAT{uuid.uuid4().hex[:8].upper()}"

                    cursor.execute("""
                        INSERT INTO `match` (match_ID, season_ID, league_ID, home_team_ID, away_team_ID,
                                            match_day, match_month, match_year, match_week, status)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'scheduled')
                    """, [match_id, season_id, league_id, match['home'], match['away'],
                          match_date.day, match_date.month, match_date.year, week_num])
            
            # Calculate and store end date based on total weeks
            total_weeks = max(weeks_map.keys()) if weeks_map else 1
            # End date is the last day of the last week
            # Since matches start from day 2, the last week ends at: start_date + total_weeks * 7
            end_date = start_date + timedelta(days=(total_weeks * 7))
            cursor.execute("""
                UPDATE season 
                SET end_day = %s, end_month = %s, end_year = %s
                WHERE season_ID = %s
            """, [end_date.day, end_date.month, end_date.year, season_id])
        
        return {
            'season_ID': season_id,
            'total_matches': total_matches,
            'total_weeks': week - 1,
            'start_date': f"{start_date.year}-{start_date.month:02d}-{start_date.day:02d}",
            'end_date': f"{end_date.year}-{end_date.month:02d}-{end_date.day:02d}"
        }, None
    
    @staticmethod
    def reset_season(league_id: str):
        """
        Reset/stop the current season for a league.
        Deletes all matches, resets season status to not started.
        """
        season = execute_query("""
            SELECT season_ID FROM season 
            WHERE league_ID = %s AND is_started = TRUE
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if not season:
            return None, "No active season found"
        
        season_id = season['season_ID']
        
        with connection.cursor() as cursor:
            # Delete all match events
            cursor.execute("""
                DELETE me FROM match_event me
                JOIN `match` m ON me.match_ID = m.match_ID
                WHERE m.season_ID = %s
            """, [season_id])
            
            # Delete all matches
            cursor.execute("DELETE FROM `match` WHERE season_ID = %s", [season_id])
            
            # Reset season
            cursor.execute("""
                UPDATE season 
                SET is_started = FALSE, is_finished = FALSE,
                    start_day = NULL, start_month = NULL, start_year = NULL
                WHERE season_ID = %s
            """, [season_id])
        
        return {'success': True, 'message': 'Season reset successfully'}, None

    @staticmethod
    def delete_league(league_id: str):
        """
        Delete a league and clean up associated data:
        - delete coaches and medical staff for teams in the league
        - unassign players (set team_ID NULL)
        - delete teams
        - delete referees for the league
        - delete seasons, matches and match_events for the league
        - finally delete the league record
        """
        league = execute_query("SELECT * FROM league WHERE league_ID = %s", [league_id], fetch_one=True)
        if not league:
            return None, "League not found"

        with connection.cursor() as cursor:
            # get teams in the league
            teams = execute_query("SELECT team_ID FROM team WHERE league_ID = %s", [league_id])
            team_ids = [t['team_ID'] for t in teams]

            if team_ids:
                # remove coaches and medical staff assigned to those teams
                cursor.execute("DELETE FROM coach WHERE team_ID IN (%s)" % 
                               ",".join(["%s"] * len(team_ids)), team_ids)
                cursor.execute("DELETE FROM medical_staff WHERE team_ID IN (%s)" % 
                               ",".join(["%s"] * len(team_ids)), team_ids)

                # unassign players from teams (make free agents)
                cursor.execute("UPDATE player SET team_ID = NULL WHERE team_ID IN (%s)" % 
                               ",".join(["%s"] * len(team_ids)), team_ids)

                # deactivate player contracts for those teams
                cursor.execute("UPDATE player_contract SET is_active = FALSE WHERE team_ID IN (%s)" % 
                               ",".join(["%s"] * len(team_ids)), team_ids)

                # delete teams
                cursor.execute("DELETE FROM team WHERE team_ID IN (%s)" % 
                               ",".join(["%s"] * len(team_ids)), team_ids)

            # delete referees for the league
            cursor.execute("DELETE FROM referee WHERE league_ID = %s", [league_id])

            # delete all match events and matches for seasons of this league
            seasons = execute_query("SELECT season_ID FROM season WHERE league_ID = %s", [league_id])
            season_ids = [s['season_ID'] for s in seasons]
            if season_ids:
                cursor.execute("DELETE me FROM match_event me JOIN `match` m ON me.match_ID = m.match_ID WHERE m.season_ID IN (%s)" % 
                               ",".join(["%s"] * len(season_ids)), season_ids)
                cursor.execute("DELETE FROM `match` WHERE season_ID IN (%s)" % 
                               ",".join(["%s"] * len(season_ids)), season_ids)
                cursor.execute("DELETE FROM season WHERE season_ID IN (%s)" % 
                               ",".join(["%s"] * len(season_ids)), season_ids)

            # finally delete league
            cursor.execute("DELETE FROM league WHERE league_ID = %s", [league_id])

        return {'success': True, 'message': 'League deleted and data cleaned up'}, None

    @staticmethod
    def cancel_season(league_id: str):
        """
        Cancel and remove the currently started season for a league only if the system date
        is the same as the season start date and no matches have been played/are in progress.
        """
        # find active season
        season = execute_query("SELECT * FROM season WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE ORDER BY season_number DESC LIMIT 1", [league_id], fetch_one=True)
        if not season:
            return None, "No active season to cancel"

        sys_date = AdminModel.get_system_date()
        # require cancellation only on the season start date
        if not (season.get('start_day') == sys_date['day'] and season.get('start_month') == sys_date['month'] and season.get('start_year') == sys_date['year']):
            return None, "Season can only be cancelled on its start date before any progress"

        # ensure no match is in progress or completed
        problematic = execute_query("SELECT match_ID, status FROM `match` WHERE season_ID = %s AND status IN ('in_progress','completed')", [season['season_ID']])
        if problematic:
            return None, "Season cannot be cancelled because matches have already started or completed"

        with connection.cursor() as cursor:
            # delete events and matches for this season
            cursor.execute("DELETE me FROM match_event me JOIN `match` m ON me.match_ID = m.match_ID WHERE m.season_ID = %s", [season['season_ID']])
            cursor.execute("DELETE FROM `match` WHERE season_ID = %s", [season['season_ID']])
            # delete the season record
            cursor.execute("DELETE FROM season WHERE season_ID = %s", [season['season_ID']])

        return {'success': True, 'message': 'Season cancelled and removed'}, None
    
    @staticmethod
    def start_new_season_after_finished(league_id: str):
        """
        Start a new season after previous season finished.
        Requirements:
        - Previous season must be finished (is_finished = TRUE)
        - No other active season should exist
        """
        # Check if there's a finished season
        finished_season = execute_query("""
            SELECT * FROM season 
            WHERE league_ID = %s AND is_finished = TRUE
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if not finished_season:
            return None, "No finished season found. Complete current season first."
        
        # Check if there's already an active season
        active_season = execute_query("""
            SELECT * FROM season 
            WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE 
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if active_season:
            return None, "A season is already in progress. Finish it first."
        
        # Start new season using existing start_season logic
        return AdminModel.start_season(league_id)
    
    # =====================================================
    # REFEREE ASSIGNMENT
    # =====================================================
    
    @staticmethod
    def get_referees(league_id: str):
        """Get all referees in a league."""
        return execute_query("""
            SELECT r.*, u.user_name, u.email,
                   (SELECT COUNT(*) FROM `match` m WHERE m.referee_ID = r.referee_ID) as total_matches
            FROM referee r
            JOIN user u ON r.user_ID = u.user_ID
            WHERE r.league_ID = %s
            ORDER BY u.user_name
        """, [league_id])
    
    @staticmethod
    def create_referee(league_id: str, user_name: str, email: str, password: str,
                      licence_no: str = None, years_of_experience: int = 0):
        """
        Create a new referee and assign to a league.
        Creates both user and referee records.
        """
        # Check league exists
        league = AdminModel.get_league(league_id)
        if not league:
            return None, "League not found"
        
        # Check email not already used
        existing = execute_query("SELECT * FROM user WHERE email = %s", [email], fetch_one=True)
        if existing:
            return None, "Email already registered"
        
        user_id = f"USR_{uuid.uuid4().hex[:8].upper()}"
        referee_id = f"REF{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            # Create user
            cursor.execute("""
                INSERT INTO user (user_ID, user_name, email, password_hash, role)
                VALUES (%s, %s, %s, %s, 'referee')
            """, [user_id, user_name, email, password])
            
            # Create referee
            cursor.execute("""
                INSERT INTO referee (referee_ID, user_ID, league_ID, licence_no, years_of_experience)
                VALUES (%s, %s, %s, %s, %s)
            """, [referee_id, user_id, league_id, licence_no or f"LIC{uuid.uuid4().hex[:6].upper()}", years_of_experience])
        
        return {
            'user_ID': user_id,
            'referee_ID': referee_id,
            'user_name': user_name,
            'email': email,
            'league_ID': league_id
        }, None
    
    @staticmethod
    def create_coach(team_id: str, user_name: str, email: str, password: str,
                    years_of_experience: int = 0):
        """
        Create a new coach and assign to a team.
        Creates both user and coach records.
        """
        # Check team exists
        team = execute_query("SELECT * FROM team WHERE team_ID = %s", [team_id], fetch_one=True)
        if not team:
            return None, "Team not found"
        
        # Check team doesn't already have a coach
        existing_coach = execute_query("SELECT * FROM coach WHERE team_ID = %s", [team_id], fetch_one=True)
        if existing_coach:
            return None, "Team already has a coach"
        
        # Check email not already used
        existing = execute_query("SELECT * FROM user WHERE email = %s", [email], fetch_one=True)
        if existing:
            return None, "Email already registered"
        
        user_id = f"USR_{uuid.uuid4().hex[:8].upper()}"
        coach_id = f"COA{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            # Create user
            cursor.execute("""
                INSERT INTO user (user_ID, user_name, email, password_hash, role)
                VALUES (%s, %s, %s, %s, 'coach')
            """, [user_id, user_name, email, password])
            
            # Create coach (schema does not include licence_no)
            cursor.execute("""
                INSERT INTO coach (coach_ID, user_ID, team_ID, years_of_experience)
                VALUES (%s, %s, %s, %s)
            """, [coach_id, user_id, team_id, years_of_experience])
        
        return {
            'user_ID': user_id,
            'coach_ID': coach_id,
            'user_name': user_name,
            'email': email,
            'team_ID': team_id
        }, None
    
    @staticmethod
    def create_medical_staff(team_id: str, user_name: str, email: str, password: str,
                            specialization: str = 'General'):
        """
        Create medical staff and assign to a team.
        Creates both user and medical_staff records.
        """
        # Check team exists
        team = execute_query("SELECT * FROM team WHERE team_ID = %s", [team_id], fetch_one=True)
        if not team:
            return None, "Team not found"
        
        # Check team doesn't already have medical staff
        existing_medical = execute_query("SELECT * FROM medical_staff WHERE team_ID = %s", [team_id], fetch_one=True)
        if existing_medical:
            return None, "Team already has medical staff"
        
        # Check email not already used
        existing = execute_query("SELECT * FROM user WHERE email = %s", [email], fetch_one=True)
        if existing:
            return None, "Email already registered"
        
        user_id = f"USR_{uuid.uuid4().hex[:8].upper()}"
        medical_staff_id = f"MED{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            # Create user
            cursor.execute("""
                INSERT INTO user (user_ID, user_name, email, password_hash, role)
                VALUES (%s, %s, %s, %s, 'medical_staff')
            """, [user_id, user_name, email, password])
            
            # Create medical staff
            cursor.execute("""
                INSERT INTO medical_staff (medical_staff_ID, user_ID, team_ID, specialization)
                VALUES (%s, %s, %s, %s)
            """, [medical_staff_id, user_id, team_id, specialization])
        
        return {
            'user_ID': user_id,
            'medical_staff_ID': medical_staff_id,
            'user_name': user_name,
            'email': email,
            'team_ID': team_id
        }, None
    
    @staticmethod
    def create_player(user_name: str, email: str, password: str, position: str,
                     nationality: str = 'Unknown', age: int = 20, 
                     market_value: float = 1000000, team_id: str = None,
                     wage: float = 50000, contract_years: int = 2):
        """
        Create a new player as free agent or assigned to a team.
        If team_id is provided, also creates a contract.
        """
        # Check email not already used
        existing = execute_query("SELECT * FROM user WHERE email = %s", [email], fetch_one=True)
        if existing:
            return None, "Email already registered"
        
        # Validate team if provided
        if team_id:
            team = execute_query("SELECT * FROM team WHERE team_ID = %s", [team_id], fetch_one=True)
            if not team:
                return None, "Team not found"
        
        user_id = f"USR_{uuid.uuid4().hex[:8].upper()}"
        player_id = f"PLY{uuid.uuid4().hex[:8].upper()}"
        
        sys_date = AdminModel.get_system_date()
        
        with connection.cursor() as cursor:
            # Create user
            cursor.execute("""
                INSERT INTO user (user_ID, user_name, email, password_hash, role)
                VALUES (%s, %s, %s, %s, 'player')
            """, [user_id, user_name, email, password])
            
            # Create player
            cursor.execute("""
                INSERT INTO player (player_ID, user_ID, team_ID, position, nationality, age, market_value)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, [player_id, user_id, team_id, position, nationality, age, market_value])
            
            # If team is assigned, create contract
            if team_id:
                contract_id = f"CON{uuid.uuid4().hex[:8].upper()}"
                end_year = sys_date['year'] + contract_years
                cursor.execute("""
                    INSERT INTO player_contract (contract_ID, player_ID, team_ID, wage, 
                                                start_day, start_month, start_year,
                                                end_day, end_month, end_year, is_active)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                """, [contract_id, player_id, team_id, wage,
                      sys_date['day'], sys_date['month'], sys_date['year'],
                      sys_date['day'], sys_date['month'], end_year])
            else:
                # Auto-list free agent on market
                listing_id = f"LST{uuid.uuid4().hex[:8].upper()}"
                cursor.execute("""
                    INSERT INTO market_listing (listing_ID, player_ID, listing_type, asking_price, 
                                               is_active, listed_day, listed_month, listed_year)
                    VALUES (%s, %s, 'free_agent', %s, TRUE, %s, %s, %s)
                """, [listing_id, player_id, market_value, sys_date['day'], sys_date['month'], sys_date['year']])
        
        return {
            'user_ID': user_id,
            'player_ID': player_id,
            'user_name': user_name,
            'email': email,
            'team_ID': team_id,
            'position': position,
            'is_free_agent': team_id is None
        }, None
    
    @staticmethod
    def seed_market_players(count: int = 50, positions: list = None):
        """
        Seed the market with free agent players.
        Creates players with random attributes for teams to purchase.
        """
        if positions is None:
            positions = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST']
        
        nationalities = ['Brazil', 'Argentina', 'Germany', 'Spain', 'France', 
                        'England', 'Italy', 'Netherlands', 'Portugal', 'Belgium']
        
        first_names = ['James', 'Luis', 'Marco', 'Alex', 'Bruno', 'Carlos', 'David', 
                      'Erik', 'Fabio', 'Gabriel', 'Hugo', 'Ivan', 'Jan', 'Kevin', 
                      'Leo', 'Max', 'Nick', 'Oscar', 'Paul', 'Roberto', 'Samuel', 
                      'Thomas', 'Victor', 'William', 'Xavier']
        
        last_names = ['Silva', 'Santos', 'Martinez', 'Garcia', 'Rodriguez', 'Fernandez',
                     'Lopez', 'Gonzalez', 'Perez', 'Schmidt', 'Muller', 'Wagner',
                     'Fischer', 'Weber', 'Meyer', 'Rossi', 'Russo', 'Romano']
        
        created_players = []
        errors = []
        
        for i in range(count):
            name = f"{random.choice(first_names)} {random.choice(last_names)}"
            email = f"player_{uuid.uuid4().hex[:8]}@market.com"
            password = "123456"
            position = random.choice(positions)
            nationality = random.choice(nationalities)
            age = random.randint(18, 35)
            
            # Market value based on age and position
            base_value = 500000
            if position in ['ST', 'CAM', 'LW', 'RW']:
                base_value = 1500000
            elif position in ['CM', 'CDM']:
                base_value = 1000000
            elif position == 'GK':
                base_value = 800000
            
            # Age modifier
            if age < 23:
                base_value *= 1.2  # Young players premium
            elif age > 30:
                base_value *= 0.7  # Older players discount
            
            market_value = int(base_value * random.uniform(0.8, 1.3))
            
            result, error = AdminModel.create_player(
                user_name=name,
                email=email,
                password=password,
                position=position,
                nationality=nationality,
                age=age,
                market_value=market_value
            )
            
            if error:
                errors.append(error)
            else:
                created_players.append(result)
        
        return {
            'success': True,
            'created_count': len(created_players),
            'errors': errors if errors else None,
            'players': created_players[:10] if created_players else []  # Return first 10 for preview
        }, None
    
    @staticmethod
    def get_all_coaches():
        """Get all coaches with their team info."""
        return execute_query("""
            SELECT c.*, u.user_name, u.email, t.name as team_name, t.team_ID,
                   l.name as league_name, l.league_ID
            FROM coach c
            JOIN user u ON c.user_ID = u.user_ID
            JOIN team t ON c.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            ORDER BY u.user_name
        """)
    
    @staticmethod
    def get_all_medical_staff():
        """Get all medical staff with their team info."""
        return execute_query("""
            SELECT m.*, u.user_name, u.email, t.name as team_name, t.team_ID,
                   l.name as league_name, l.league_ID
            FROM medical_staff m
            JOIN user u ON m.user_ID = u.user_ID
            JOIN team t ON m.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            ORDER BY u.user_name
        """)
    
    @staticmethod
    def get_free_agents():
        """Get all free agent players (no team) who are listed on market."""
        return execute_query("""
            SELECT p.*, u.user_name, u.email, ml.asking_price, ml.listing_ID
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN market_listing ml ON p.player_ID = ml.player_ID AND ml.is_active = TRUE
            WHERE p.team_ID IS NULL
            ORDER BY p.market_value DESC
        """)
    
    @staticmethod
    def assign_referee(match_id: str, referee_id: str):
        """
        Assign or unassign a referee to/from a match.
        Rule: A referee cannot be assigned to two matches on the same day.
        Rule: Cannot assign/unassign referees after the league season has started.
        Pass referee_id as None or empty string to unassign.
        """
        # Get match details
        match = execute_query("SELECT * FROM `match` WHERE match_ID = %s", [match_id], fetch_one=True)
        if not match:
            return None, "Match not found"
        
        season = execute_query("""
            SELECT season_ID, start_day, start_month, start_year, league_ID
            FROM season
            WHERE season_ID = %s
        """, [match['season_ID']], fetch_one=True)
        
        if season and season['start_day']:
            sys_date = AdminModel.get_system_date()
            current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
            season_start = date(season['start_year'], season['start_month'], season['start_day'])
            
            if current_date > season_start:
                return None, "Cannot assign or unassign referees after the season start date"
        
        # Handle unassignment (referee_id is None or empty string)
        if not referee_id:
            with connection.cursor() as cursor:
                cursor.execute("UPDATE `match` SET referee_ID = NULL WHERE match_ID = %s", [match_id])
            return {'success': True, 'message': 'Referee unassigned successfully'}, None
        
        # Get referee
        referee = execute_query("SELECT * FROM referee WHERE referee_ID = %s", [referee_id], fetch_one=True)
        if not referee:
            return None, "Referee not found"
        
        # Check referee is in same league
        if referee['league_ID'] != match['league_ID']:
            return None, "Referee is not in this league"
        
        # Check referee doesn't have another match on same day
        same_day_match = execute_query("""
            SELECT match_ID FROM `match`
            WHERE referee_ID = %s 
              AND match_day = %s AND match_month = %s AND match_year = %s
              AND match_ID != %s
        """, [referee_id, match['match_day'], match['match_month'], match['match_year'], match_id], fetch_one=True)
        
        if same_day_match:
            return None, "Referee already assigned to another match on this day"
        
        # Assign referee
        with connection.cursor() as cursor:
            cursor.execute("UPDATE `match` SET referee_ID = %s WHERE match_ID = %s", [referee_id, match_id])
        
        return {'success': True, 'message': 'Referee assigned successfully'}, None
    
    # =====================================================
    # FIXTURES AND STANDINGS
    # =====================================================
    
    @staticmethod
    def get_fixtures(league_id: str, week: int = None):
        """Get fixtures for a league, optionally filtered by week. Only returns current season matches."""
        # Get current active season
        season = execute_query("""
            SELECT season_ID FROM season 
            WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if not season:
            return []  # No active season
        
        sql = """
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name,
                   u.user_name as referee_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN referee r ON m.referee_ID = r.referee_ID
            LEFT JOIN user u ON r.user_ID = u.user_ID
            WHERE m.season_ID = %s
        """
        params = [season['season_ID']]
        
        if week:
            sql += " AND m.match_week = %s"
            params.append(week)
        
        sql += " ORDER BY m.match_year, m.match_month, m.match_day, m.match_week"
        
        return execute_query(sql, params)
    
    @staticmethod
    def get_standings(league_id: str):
        """Get league standings."""
        # Get current season
        season = execute_query("""
            SELECT season_ID FROM season 
            WHERE league_ID = %s AND is_started = TRUE
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if not season:
            return []
        
        return execute_query("""
            SELECT 
                t.team_ID, t.name as team_name,
                COUNT(CASE WHEN m.status = 'completed' THEN 1 END) as played,
                COUNT(CASE WHEN m.status = 'completed' AND 
                    ((m.home_team_ID = t.team_ID AND m.home_score > m.away_score) OR
                     (m.away_team_ID = t.team_ID AND m.away_score > m.home_score)) THEN 1 END) as wins,
                COUNT(CASE WHEN m.status = 'completed' AND m.home_score = m.away_score THEN 1 END) as draws,
                COUNT(CASE WHEN m.status = 'completed' AND 
                    ((m.home_team_ID = t.team_ID AND m.home_score < m.away_score) OR
                     (m.away_team_ID = t.team_ID AND m.away_score < m.home_score)) THEN 1 END) as losses,
                COALESCE(SUM(CASE WHEN m.status = 'completed' THEN
                    CASE WHEN m.home_team_ID = t.team_ID THEN m.home_score ELSE m.away_score END
                END), 0) as goals_for,
                COALESCE(SUM(CASE WHEN m.status = 'completed' THEN
                    CASE WHEN m.home_team_ID = t.team_ID THEN m.away_score ELSE m.home_score END
                END), 0) as goals_against,
                COUNT(CASE WHEN m.status = 'completed' AND 
                    ((m.home_team_ID = t.team_ID AND m.home_score > m.away_score) OR
                     (m.away_team_ID = t.team_ID AND m.away_score > m.home_score)) THEN 1 END) * 3 +
                COUNT(CASE WHEN m.status = 'completed' AND m.home_score = m.away_score THEN 1 END) as points
            FROM team t
            LEFT JOIN `match` m ON (m.home_team_ID = t.team_ID OR m.away_team_ID = t.team_ID) 
                                   AND m.season_ID = %s
            WHERE t.league_ID = %s
            GROUP BY t.team_ID, t.name
            ORDER BY points DESC, goals_for - goals_against DESC, goals_for DESC
        """, [season['season_ID'], league_id])
    
    @staticmethod
    def get_top_scorers(league_id: str, limit: int = 10):
        """Get top scorers in the league."""
        season = execute_query("""
            SELECT season_ID FROM season 
            WHERE league_ID = %s AND is_started = TRUE
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if not season:
            return []
        
        return execute_query("""
            SELECT p.player_ID, u.user_name as player_name, t.name as team_name,
                   COUNT(*) as goals
            FROM match_event me
            JOIN `match` m ON me.match_ID = m.match_ID
            JOIN player p ON me.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            WHERE m.season_ID = %s AND me.event_type = 'goal'
            GROUP BY p.player_ID, u.user_name, t.name
            ORDER BY goals DESC
            LIMIT %s
        """, [season['season_ID'], limit])

    @staticmethod
    def get_match_statistics(match_id: str):
        """Get detailed statistics for a specific match including player performances."""
        match = execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, 
                   at.name as away_team_name,
                   s.season_number,
                   l.name as league_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            JOIN season s ON m.season_ID = s.season_ID
            JOIN league l ON s.league_ID = l.league_ID
            WHERE m.match_ID = %s
        """, [match_id], fetch_one=True)
        
        if not match:
            return None, "Match not found"
        
        # Get all match events (goals, cards, etc.)
        events = execute_query("""
            SELECT me.*, 
                   p.player_ID, 
                   u.user_name as player_name,
                   t.name as team_name,
                   t.team_ID
            FROM match_event me
            JOIN player p ON me.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team t ON p.team_ID = t.team_ID
            WHERE me.match_ID = %s
            ORDER BY me.event_minute
        """, [match_id])
        
        # Get player statistics aggregated from match_event and match_lineup tables
        # This computes stats for all players who participated in this match
        player_stats_raw = execute_query("""
            SELECT 
                p.player_ID,
                p.position,
                u.user_name as player_name,
                t.name as team_name,
                t.team_ID,
                ml.is_starter,
                COALESCE(SUM(CASE WHEN me.event_type = 'goal' THEN 1 ELSE 0 END), 0) as goals,
                COALESCE(SUM(CASE WHEN me.event_type = 'assist' THEN 1 ELSE 0 END), 0) as assists,
                COALESCE(SUM(CASE WHEN me.event_type = 'yellow_card' THEN 1 ELSE 0 END), 0) as yellow_card,
                COALESCE(SUM(CASE WHEN me.event_type = 'red_card' THEN 1 ELSE 0 END), 0) as red_card,
                COALESCE(SUM(CASE WHEN me.event_type = 'corner' THEN 1 ELSE 0 END), 0) as corners,
                COALESCE(SUM(CASE WHEN me.event_type = 'throw_in' THEN 1 ELSE 0 END), 0) as throw_ins,
                COALESCE(SUM(CASE WHEN me.event_type = 'substitution_out' THEN 1 ELSE 0 END), 0) as subbed_out
            FROM match_lineup ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team t ON ml.team_ID = t.team_ID
            LEFT JOIN match_event me ON me.player_ID = p.player_ID AND me.match_ID = ml.match_ID
            WHERE ml.match_ID = %s
            GROUP BY p.player_ID, p.position, u.user_name, t.name, t.team_ID, ml.is_starter
            ORDER BY goals DESC, assists DESC
        """, [match_id])
        
        # Calculate match rating for each player
        # Algorithm: Base 6.0 + bonuses - penalties (scale 1-10)
        player_stats = []
        for stat in player_stats_raw:
            rating = 6.0  # Base rating (average performance)
            
            # Convert Decimal values to int to avoid type errors
            goals = int(stat['goals'] or 0)
            assists = int(stat['assists'] or 0)
            corners = int(stat['corners'] or 0)
            throw_ins = int(stat['throw_ins'] or 0)
            yellow_card = int(stat['yellow_card'] or 0)
            red_card = int(stat['red_card'] or 0)
            subbed_out = int(stat['subbed_out'] or 0)
            
            # Positive contributions
            rating += goals * 1.5        # +1.5 per goal
            rating += assists * 1.0      # +1.0 per assist
            rating += corners * 0.3      # +0.3 per corner
            rating += throw_ins * 0.2    # +0.2 per throw-in
            
            # Starter bonus
            if stat['is_starter']:
                rating += 0.5                    # +0.5 for starting
            
            # Negative impacts
            rating -= yellow_card * 0.5  # -0.5 per yellow card
            rating -= red_card * 2.0     # -2.0 per red card
            rating -= subbed_out * 0.3   # -0.3 if substituted out
            
            # Clean sheet bonus for defenders/goalkeepers
            position = (stat.get('position') or '').lower()
            team_id = stat['team_ID']
            is_defender_or_gk = position in ['goalkeeper', 'defender', 'gk', 'cb', 'lb', 'rb', 'def']
            
            if is_defender_or_gk:
                # Check if their team kept a clean sheet
                if team_id == match['home_team_ID'] and match['away_score'] == 0:
                    rating += 0.5  # Clean sheet bonus
                elif team_id == match['away_team_ID'] and match['home_score'] == 0:
                    rating += 0.5  # Clean sheet bonus
            
            # Cap rating between 1.0 and 10.0
            rating = max(1.0, min(10.0, rating))
            
            player_stats.append({
                'player_ID': stat['player_ID'],
                'player_name': stat['player_name'],
                'team_name': stat['team_name'],
                'team_ID': stat['team_ID'],
                'goals': goals,
                'assists': assists,
                'yellow_card': yellow_card,
                'red_card': red_card,
                'rating': round(rating, 1)
            })
        
        # Sort by rating descending
        player_stats.sort(key=lambda x: x['rating'], reverse=True)
        
        return {
            'match': match,
            'events': events,
            'player_stats': player_stats
        }, None
    
    @staticmethod
    def get_season_player_statistics(league_id: str):
        """Get aggregated player statistics for the current season."""
        # Get current season
        season = execute_query("""
            SELECT season_ID FROM season 
            WHERE league_ID = %s AND is_started = TRUE
            ORDER BY season_number DESC LIMIT 1
        """, [league_id], fetch_one=True)
        
        if not season:
            return [], "No active season found"
        
        # Aggregate statistics from match_event and match_lineup tables
        stats = execute_query("""
            SELECT 
                p.player_ID,
                u.user_name as player_name,
                t.name as team_name,
                p.position,
                COUNT(DISTINCT ml.match_ID) as matches_played,
                COALESCE(SUM(CASE WHEN me.event_type = 'goal' THEN 1 ELSE 0 END), 0) as total_goals,
                COALESCE(SUM(CASE WHEN me.event_type = 'assist' THEN 1 ELSE 0 END), 0) as total_assists,
                COALESCE(SUM(CASE WHEN me.event_type = 'yellow_card' THEN 1 ELSE 0 END), 0) as yellow_cards,
                COALESCE(SUM(CASE WHEN me.event_type = 'red_card' THEN 1 ELSE 0 END), 0) as red_cards,
                0 as avg_rating
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            LEFT JOIN match_lineup ml ON p.player_ID = ml.player_ID
            LEFT JOIN `match` m ON ml.match_ID = m.match_ID AND m.season_ID = %s AND m.status = 'completed'
            LEFT JOIN match_event me ON p.player_ID = me.player_ID AND me.match_ID = m.match_ID
            WHERE t.league_ID = %s
            GROUP BY p.player_ID, u.user_name, t.name, p.position
            HAVING matches_played > 0
            ORDER BY total_goals DESC, total_assists DESC
        """, [season['season_ID'], league_id])
        
        return stats, None

    # =====================================================
    # SEASON MANAGEMENT - NEW ENDPOINTS
    # =====================================================
    
    @staticmethod
    def get_seasons(league_id: str):
        """Get all seasons for a league."""
        return execute_query("""
            SELECT 
                s.season_ID,
                s.league_ID,
                s.season_number,
                s.is_started,
                s.is_finished,
                s.start_day,
                s.start_month,
                s.start_year,
                s.end_day,
                s.end_month,
                s.end_year,
                l.name as league_name,
                (SELECT COUNT(*) FROM `match` m WHERE m.season_ID = s.season_ID) as total_matches,
                (SELECT COUNT(*) FROM `match` m WHERE m.season_ID = s.season_ID AND m.status = 'completed') as completed_matches
            FROM season s
            JOIN league l ON s.league_ID = l.league_ID
            WHERE s.league_ID = %s
            ORDER BY s.season_number DESC
        """, [league_id])
    
    @staticmethod
    def get_matches_by_season(league_id: str, season_id: str = None):
        """Get all matches for a league and optionally filter by season."""
        sql = """
            SELECT 
                m.match_ID,
                m.season_ID,
                m.league_ID,
                m.home_team_ID,
                m.away_team_ID,
                m.match_day,
                m.match_month,
                m.match_year,
                m.match_week,
                m.status,
                m.home_score,
                m.away_score,
                m.referee_ID,
                ht.name as home_team_name,
                at.name as away_team_name,
                u.user_name as referee_name,
                s.season_number
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN referee r ON m.referee_ID = r.referee_ID
            LEFT JOIN user u ON r.user_ID = u.user_ID
            JOIN season s ON m.season_ID = s.season_ID
            WHERE m.league_ID = %s
        """
        params = [league_id]
        
        if season_id:
            sql += " AND m.season_ID = %s"
            params.append(season_id)
        
        sql += " ORDER BY m.match_year DESC, m.match_month DESC, m.match_day DESC, m.match_week DESC"
        
        return execute_query(sql, params)
    
    @staticmethod
    def get_standings_by_season(league_id: str, season_id: str = None):
        """Get league standings, optionally filter by specific season."""
        # Get the target season
        if season_id:
            season = execute_query("""
                SELECT season_ID FROM season 
                WHERE season_ID = %s AND league_ID = %s
            """, [season_id, league_id], fetch_one=True)
        else:
            # Get current active season
            season = execute_query("""
                SELECT season_ID FROM season 
                WHERE league_ID = %s AND is_started = TRUE
                ORDER BY season_number DESC LIMIT 1
            """, [league_id], fetch_one=True)
        
        if not season:
            return []
        
        return execute_query("""
            SELECT 
                t.team_ID, t.name as team_name,
                COUNT(CASE WHEN m.status = 'completed' THEN 1 END) as played,
                COUNT(CASE WHEN m.status = 'completed' AND 
                    ((m.home_team_ID = t.team_ID AND m.home_score > m.away_score) OR
                     (m.away_team_ID = t.team_ID AND m.away_score > m.home_score)) THEN 1 END) as wins,
                COUNT(CASE WHEN m.status = 'completed' AND m.home_score = m.away_score THEN 1 END) as draws,
                COUNT(CASE WHEN m.status = 'completed' AND 
                    ((m.home_team_ID = t.team_ID AND m.home_score < m.away_score) OR
                     (m.away_team_ID = t.team_ID AND m.away_score < m.home_score)) THEN 1 END) as losses,
                COALESCE(SUM(CASE WHEN m.status = 'completed' THEN
                    CASE WHEN m.home_team_ID = t.team_ID THEN m.home_score ELSE m.away_score END
                END), 0) as goals_for,
                COALESCE(SUM(CASE WHEN m.status = 'completed' THEN
                    CASE WHEN m.home_team_ID = t.team_ID THEN m.away_score ELSE m.home_score END
                END), 0) as goals_against,
                COUNT(CASE WHEN m.status = 'completed' AND 
                    ((m.home_team_ID = t.team_ID AND m.home_score > m.away_score) OR
                     (m.away_team_ID = t.team_ID AND m.away_score > m.home_score)) THEN 1 END) * 3 +
                COUNT(CASE WHEN m.status = 'completed' AND m.home_score = m.away_score THEN 1 END) as points
            FROM team t
            LEFT JOIN `match` m ON (m.home_team_ID = t.team_ID OR m.away_team_ID = t.team_ID) 
                                   AND m.season_ID = %s
            WHERE t.league_ID = %s
            GROUP BY t.team_ID, t.name
            ORDER BY points DESC, goals_for - goals_against DESC, goals_for DESC
        """, [season['season_ID'], league_id])
    
    @staticmethod
    def get_player_statistics_by_season(league_id: str, season_id: str = None):
        """Get player statistics, optionally filter by specific season."""
        # Get the target season
        if season_id:
            season = execute_query("""
                SELECT season_ID FROM season 
                WHERE season_ID = %s AND league_ID = %s
            """, [season_id, league_id], fetch_one=True)
        else:
            # Get current active season
            season = execute_query("""
                SELECT season_ID FROM season 
                WHERE league_ID = %s AND is_started = TRUE
                ORDER BY season_number DESC LIMIT 1
            """, [league_id], fetch_one=True)
        
        if not season:
            return [], "No season found"
        
        # Get total matches in season for consistency calculation
        total_matches_result = execute_query("""
            SELECT COUNT(*) as total FROM `match` 
            WHERE season_ID = %s AND status = 'completed'
        """, [season['season_ID']], fetch_one=True)
        total_season_matches = total_matches_result['total'] if total_matches_result else 1
        # Avoid division by zero
        total_season_matches = max(total_season_matches, 1)
        
        # Aggregate statistics from match_event and match_lineup tables
        stats_raw = execute_query("""
            SELECT 
                p.player_ID,
                u.user_name as player_name,
                t.name as team_name,
                p.position,
                COUNT(DISTINCT ml.match_ID) as matches_played,
                SUM(CASE WHEN ml.is_starter = 1 THEN 1 ELSE 0 END) as matches_started,
                COALESCE(SUM(CASE WHEN me.event_type = 'goal' THEN 1 ELSE 0 END), 0) as total_goals,
                COALESCE(SUM(CASE WHEN me.event_type = 'assist' THEN 1 ELSE 0 END), 0) as total_assists,
                COALESCE(SUM(CASE WHEN me.event_type = 'yellow_card' THEN 1 ELSE 0 END), 0) as yellow_cards,
                COALESCE(SUM(CASE WHEN me.event_type = 'red_card' THEN 1 ELSE 0 END), 0) as red_cards
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            LEFT JOIN match_lineup ml ON p.player_ID = ml.player_ID
            LEFT JOIN `match` m ON ml.match_ID = m.match_ID AND m.season_ID = %s AND m.status = 'completed'
            LEFT JOIN match_event me ON p.player_ID = me.player_ID AND me.match_ID = m.match_ID
            WHERE t.league_ID = %s
            GROUP BY p.player_ID, u.user_name, t.name, p.position
            HAVING matches_played > 0
            ORDER BY total_goals DESC, total_assists DESC
        """, [season['season_ID'], league_id])
        
        # Calculate season rating for each player
        # Algorithm: Base 5.0 + Performance + Consistency + Discipline (scale 1-10)
        stats = []
        for stat in stats_raw:
            # Convert Decimal values to int/float to avoid type errors
            matches_played = int(stat['matches_played'] or 0)
            matches_started = int(stat['matches_started'] or 0)
            total_goals = int(stat['total_goals'] or 0)
            total_assists = int(stat['total_assists'] or 0)
            yellow_cards = int(stat['yellow_cards'] or 0)
            red_cards = int(stat['red_cards'] or 0)
            
            matches = max(matches_played, 1)  # Avoid division by zero
            
            # Base rating
            rating = 5.0
            
            # Performance Score (max +3.0)
            # Goals per match contribution (max +2.0)
            goals_per_match = total_goals / matches
            rating += min(goals_per_match * 2.0, 2.0)
            
            # Assists per match contribution (max +1.0)
            assists_per_match = total_assists / matches
            rating += min(assists_per_match * 1.5, 1.0)
            
            # Consistency Score (max +1.5)
            # Based on appearances relative to total season matches
            appearance_ratio = matches_played / total_season_matches
            rating += min(appearance_ratio * 1.5, 1.5)
            
            # Starter Bonus (max +0.5)
            # Reward players who are regularly starting
            if matches_played > 0:
                starter_ratio = matches_started / matches_played
                rating += starter_ratio * 0.5
            
            # Discipline Score (starts at +1.0, can reduce)
            discipline = 1.0
            discipline -= (yellow_cards / matches) * 0.3
            discipline -= (red_cards / matches) * 1.0
            discipline = max(discipline, -1.0)  # Floor at -1.0
            rating += discipline
            
            # Cap rating between 1.0 and 10.0
            rating = max(1.0, min(10.0, rating))
            
            stats.append({
                'player_ID': stat['player_ID'],
                'player_name': stat['player_name'],
                'team_name': stat['team_name'],
                'position': stat['position'],
                'matches_played': matches_played,
                'total_goals': total_goals,
                'total_assists': total_assists,
                'yellow_cards': yellow_cards,
                'red_cards': red_cards,
                'avg_rating': round(rating, 2)
            })
        
        # Sort by rating descending
        stats.sort(key=lambda x: x['avg_rating'], reverse=True)
        
        return stats, None

    # =====================================================
    # MATCH LINEUPS (for Admin view)
    # =====================================================
    
    @staticmethod
    def get_match_lineups(match_id: str):
        """
        Get both teams' submitted lineups for a match with player status indicators.
        Returns home and away lineup with injury/suspension/yellow card/red card info.
        For completed matches, shows status at the TIME of the match, not current status.
        """
        # Get match details
        match = execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, 
                   at.name as away_team_name,
                   m.home_lineup_submitted,
                   m.away_lineup_submitted
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.match_ID = %s
        """, [match_id], fetch_one=True)
        
        if not match:
            return None, "Match not found"
        
        # Build match date for historical comparison
        match_day = match['match_day']
        match_month = match['match_month']
        match_year = match['match_year']
        is_completed = match['status'] == 'completed'
        
        # Get players suspended specifically for THIS match (from red_card_suspension table)
        suspended_for_this_match = execute_query("""
            SELECT player_ID FROM red_card_suspension
            WHERE suspended_for_match_ID = %s AND status = 'active'
        """, [match_id]) or []
        suspended_player_ids = {s['player_ID'] for s in suspended_for_this_match}
        
        # For completed matches, get players who were injured AT THE TIME of the match
        # For upcoming/scheduled matches, use current injury status
        if is_completed:
            # Check injury records: player was injured if match date falls between injury date and recovery date
            injured_at_match_time = execute_query("""
                SELECT DISTINCT i.player_ID 
                FROM injury i
                WHERE i.status = 'active' OR i.status = 'recovered'
                AND (
                    -- Match date is on or after injury date
                    (i.injury_year < %s OR 
                     (i.injury_year = %s AND i.injury_month < %s) OR
                     (i.injury_year = %s AND i.injury_month = %s AND i.injury_day <= %s))
                    AND
                    -- Match date is on or before recovery date
                    (i.recovery_year > %s OR 
                     (i.recovery_year = %s AND i.recovery_month > %s) OR
                     (i.recovery_year = %s AND i.recovery_month = %s AND i.recovery_day >= %s))
                )
            """, [match_year, match_year, match_month, match_year, match_month, match_day,
                  match_year, match_year, match_month, match_year, match_month, match_day]) or []
            injured_player_ids_at_match = {i['player_ID'] for i in injured_at_match_time}
        else:
            injured_player_ids_at_match = None  # Will use current is_injured flag
        
        # Get yellow cards in THIS match only (to detect double yellow = red)
        # Note: We no longer track accumulated yellows across matches since that's not a rule violation
        yellow_cards_this_match = execute_query("""
            SELECT player_ID, COUNT(*) as yellow_count
            FROM match_event
            WHERE match_ID = %s AND event_type = 'yellow_card'
            GROUP BY player_ID
        """, [match_id]) or []
        yellow_in_match_counts = {yc['player_ID']: int(yc['yellow_count']) for yc in yellow_cards_this_match}
        
        # Get red cards from this match (players who got red card in this game - for completed matches)
        red_cards_in_match = execute_query("""
            SELECT player_ID FROM match_event
            WHERE match_ID = %s AND event_type = 'red_card'
        """, [match_id]) or []
        red_card_player_ids = {rc['player_ID'] for rc in red_cards_in_match}
        
        # Get home team lineup with player details
        home_lineup = execute_query("""
            SELECT ml.lineup_ID, ml.is_starter, ml.position_order,
                   p.player_ID, p.position, p.is_injured, p.is_suspended, p.injury_description,
                   u.user_name as player_name
            FROM match_lineup ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE ml.match_ID = %s AND ml.team_ID = %s
            ORDER BY ml.position_order
        """, [match_id, match['home_team_ID']]) or []
        
        # Get away team lineup
        away_lineup = execute_query("""
            SELECT ml.lineup_ID, ml.is_starter, ml.position_order,
                   p.player_ID, p.position, p.is_injured, p.is_suspended, p.injury_description,
                   u.user_name as player_name
            FROM match_lineup ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE ml.match_ID = %s AND ml.team_ID = %s
            ORDER BY ml.position_order
        """, [match_id, match['away_team_ID']]) or []
        
        # Enrich lineup data with status info
        def enrich_player(player):
            player_id = player['player_ID']
            yellow_count_this_match = yellow_in_match_counts.get(player_id, 0)
            is_suspended_for_this = player_id in suspended_player_ids
            has_red = player_id in red_card_player_ids
            has_double_yellow = yellow_count_this_match >= 2  # 2 yellows in this match = sent off
            
            # For completed matches, check if player was injured at match time
            # For upcoming matches, use current is_injured flag
            if is_completed and injured_player_ids_at_match is not None:
                was_injured = player_id in injured_player_ids_at_match
            else:
                was_injured = bool(player.get('is_injured'))
            
            return {
                **player,
                'yellow_cards_this_match': yellow_count_this_match,
                'suspended_for_this_match': is_suspended_for_this,
                'has_red_card_this_match': has_red,
                'has_double_yellow_this_match': has_double_yellow,
                'status_flags': {
                    'injured': was_injured,  # Historical for completed, current for upcoming
                    'suspended': is_suspended_for_this,  # Suspended specifically for THIS match
                    'yellow_cards_this_match': yellow_count_this_match,  # Only show yellows in THIS match
                    'red_card': has_red,  # Red card received in THIS match
                    'double_yellow': has_double_yellow  # 2 yellows in this match = sent off
                }
            }
        
        return {
            'match_ID': match_id,
            'home_team': {
                'team_ID': match['home_team_ID'],
                'name': match['home_team_name'],
                'lineup_submitted': bool(match['home_lineup_submitted']),
                'players': [enrich_player(p) for p in home_lineup]
            },
            'away_team': {
                'team_ID': match['away_team_ID'],
                'name': match['away_team_name'],
                'lineup_submitted': bool(match['away_lineup_submitted']),
                'players': [enrich_player(p) for p in away_lineup]
            }
        }, None

    # =====================================================
    # RED CARD SUSPENSION MANAGEMENT (Admin)
    # =====================================================
    
    @staticmethod
    def get_all_suspensions(league_id: str = None, status: str = None):
        """
        Get all red card suspensions, optionally filtered by league and status.
        Returns suspension details with player, team, and match info.
        """
        query = """
            SELECT 
                rcs.suspension_ID,
                rcs.player_ID,
                rcs.team_ID,
                rcs.red_card_match_ID,
                rcs.suspended_for_match_ID,
                rcs.status,
                rcs.created_at,
                u.user_name as player_name,
                t.name as team_name,
                l.league_ID,
                l.name as league_name,
                -- Red card match info
                rcm.match_day as red_card_day,
                rcm.match_month as red_card_month,
                rcm.match_year as red_card_year,
                rcht.name as red_card_home_team,
                rcat.name as red_card_away_team,
                -- Suspended for match info
                sfm.match_day as suspended_day,
                sfm.match_month as suspended_month,
                sfm.match_year as suspended_year,
                sfht.name as suspended_home_team,
                sfat.name as suspended_away_team,
                sfm.status as suspended_match_status,
                -- Check if from double yellow
                (SELECT COUNT(*) FROM match_event me 
                 WHERE me.match_ID = rcs.red_card_match_ID 
                   AND me.player_ID = rcs.player_ID 
                   AND me.event_type = 'yellow_card') as yellow_cards_in_match
            FROM red_card_suspension rcs
            JOIN player p ON rcs.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team t ON rcs.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            JOIN `match` rcm ON rcs.red_card_match_ID = rcm.match_ID
            JOIN team rcht ON rcm.home_team_ID = rcht.team_ID
            JOIN team rcat ON rcm.away_team_ID = rcat.team_ID
            JOIN `match` sfm ON rcs.suspended_for_match_ID = sfm.match_ID
            JOIN team sfht ON sfm.home_team_ID = sfht.team_ID
            JOIN team sfat ON sfm.away_team_ID = sfat.team_ID
            WHERE 1=1
        """
        params = []
        
        if league_id:
            query += " AND l.league_ID = %s"
            params.append(league_id)
        
        if status:
            query += " AND rcs.status = %s"
            params.append(status)
        
        query += " ORDER BY rcs.created_at DESC"
        
        suspensions = execute_query(query, params) or []
        
        # Format the results
        result = []
        for s in suspensions:
            result.append({
                'suspension_ID': s['suspension_ID'],
                'player_ID': s['player_ID'],
                'player_name': s['player_name'],
                'team_ID': s['team_ID'],
                'team_name': s['team_name'],
                'league_ID': s['league_ID'],
                'league_name': s['league_name'],
                'status': s['status'],
                'is_double_yellow': int(s['yellow_cards_in_match'] or 0) >= 2,
                'red_card_match': {
                    'match_ID': s['red_card_match_ID'],
                    'date': f"{s['red_card_day']}/{s['red_card_month']}/{s['red_card_year']}",
                    'teams': f"{s['red_card_home_team']} vs {s['red_card_away_team']}"
                },
                'suspended_for_match': {
                    'match_ID': s['suspended_for_match_ID'],
                    'date': f"{s['suspended_day']}/{s['suspended_month']}/{s['suspended_year']}",
                    'teams': f"{s['suspended_home_team']} vs {s['suspended_away_team']}",
                    'status': s['suspended_match_status']
                },
                'created_at': str(s['created_at'])
            })
        
        return result, None
    
    @staticmethod
    def delete_suspension(suspension_id: str):
        """
        Delete/lift a red card suspension. This will:
        1. Delete the red card event from match_event table
        2. Delete the suspension record
        3. Clear player's is_suspended flag if no other active suspensions remain
        
        Note: This is consistent with goal deletion behavior - removes the event from match history.
        """
        # Get the suspension first
        suspension = execute_query("""
            SELECT * FROM red_card_suspension WHERE suspension_ID = %s
        """, [suspension_id], fetch_one=True)
        
        if not suspension:
            return None, "Suspension not found"
        
        player_id = suspension['player_ID']
        red_card_event_id = suspension['red_card_event_ID']
        
        with connection.cursor() as cursor:
            # 1. Delete the red card event from match_event table
            # This removes it from match history (consistent with goal deletion)
            cursor.execute("""
                DELETE FROM match_event WHERE event_ID = %s
            """, [red_card_event_id])
            
            # 2. Delete the suspension record
            cursor.execute("""
                DELETE FROM red_card_suspension WHERE suspension_ID = %s
            """, [suspension_id])
            
            # 3. Check if player has any other active suspensions
            cursor.execute("""
                SELECT COUNT(*) as count FROM red_card_suspension 
                WHERE player_ID = %s AND status = 'active'
            """, [player_id])
            remaining = cursor.fetchone()
            
            # If no other active suspensions, clear player's is_suspended flag
            if remaining and remaining[0] == 0:
                cursor.execute("""
                    UPDATE player SET is_suspended = FALSE WHERE player_ID = %s
                """, [player_id])
        
        return {
            'success': True, 
            'message': 'Suspension lifted successfully. Red card event removed from match history.'
        }, None
    # =====================================================
    # GOAL MANAGEMENT (For Admin Match Editing)
    # =====================================================
    
    @staticmethod
    def get_match_goals(match_id: str):
        """
        Get all goals for a specific match.
        Returns goals with player info, team info, and event details.
        """
        match = execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, 
                   at.name as away_team_name,
                   s.season_ID
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            JOIN season s ON m.season_ID = s.season_ID
            WHERE m.match_ID = %s
        """, [match_id], fetch_one=True)
        
        if not match:
            return None, "Match not found"
        
        goals = execute_query("""
            SELECT 
                me.event_ID,
                me.event_type,
                me.event_minute,
                me.description,
                me.player_ID,
                u.user_name as player_name,
                t.team_ID,
                t.name as team_name,
                CASE WHEN t.team_ID = %s THEN 'home' ELSE 'away' END as team_side
            FROM match_event me
            JOIN player p ON me.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team t ON me.team_ID = t.team_ID
            WHERE me.match_ID = %s AND me.event_type = 'goal'
            ORDER BY me.event_minute ASC
        """, [match['home_team_ID'], match_id])
        
        return {
            'match_ID': match_id,
            'home_team': match['home_team_name'],
            'away_team': match['away_team_name'],
            'home_team_id': match['home_team_ID'],
            'away_team_id': match['away_team_ID'],
            'home_score': match['home_score'],
            'away_score': match['away_score'],
            'status': match['status'],
            'goals': goals or []
        }, None
    
    @staticmethod
    @transaction.atomic
    def delete_goal(event_id: str):
        """
        Delete a goal from a match. This will:
        1. Delete the goal event from match_event table
        2. Delete associated assist event if exists
        3. Update the match score (home_score or away_score)
        4. The standings will be automatically recalculated since they're derived from match scores
        
        Note: This can be done even on completed matches (admin privilege).
        The league standings will reflect the change immediately since standings
        are calculated dynamically from match results.
        """
        # Get the goal event details
        goal = execute_query("""
            SELECT 
                me.event_ID,
                me.match_ID,
                me.player_ID,
                me.team_ID,
                me.event_minute,
                m.home_team_ID,
                m.away_team_ID,
                m.home_score,
                m.away_score,
                m.status,
                m.season_ID,
                u.user_name as player_name,
                t.name as team_name
            FROM match_event me
            JOIN `match` m ON me.match_ID = m.match_ID
            JOIN player p ON me.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team t ON me.team_ID = t.team_ID
            WHERE me.event_ID = %s AND me.event_type = 'goal'
        """, [event_id], fetch_one=True)
        
        if not goal:
            return None, "Goal event not found"
        
        match_id = goal['match_ID']
        team_id = goal['team_ID']
        is_home_goal = team_id == goal['home_team_ID']
        
        with connection.cursor() as cursor:
            # 1. Delete any associated assist events for this goal
            # Assists are typically linked by same match, same minute
            cursor.execute("""
                DELETE FROM match_event 
                WHERE match_ID = %s 
                  AND event_type = 'assist' 
                  AND event_minute = %s
            """, [match_id, goal['event_minute']])
            
            # 2. Delete the goal event itself
            cursor.execute("""
                DELETE FROM match_event WHERE event_ID = %s
            """, [event_id])
            
            # 3. Update match score
            if is_home_goal:
                cursor.execute("""
                    UPDATE `match` 
                    SET home_score = GREATEST(0, home_score - 1)
                    WHERE match_ID = %s
                """, [match_id])
            else:
                cursor.execute("""
                    UPDATE `match` 
                    SET away_score = GREATEST(0, away_score - 1)
                    WHERE match_ID = %s
                """, [match_id])
        
        # Get updated match info
        updated_match = execute_query("""
            SELECT home_score, away_score FROM `match` WHERE match_ID = %s
        """, [match_id], fetch_one=True)
        
        return {
            'success': True,
            'message': f"Goal by {goal['player_name']} ({goal['team_name']}) at minute {goal['event_minute']} deleted successfully",
            'deleted_goal': {
                'event_ID': event_id,
                'player_name': goal['player_name'],
                'team_name': goal['team_name'],
                'minute': goal['event_minute']
            },
            'updated_score': {
                'home_score': updated_match['home_score'],
                'away_score': updated_match['away_score']
            }
        }, None