"""
Referee Model
Handles all referee operations: match reporting, event logging.
"""
import uuid
from datetime import date
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection, transaction


class RefereeModel(BaseModel):
    """Model for referee operations."""
    
    @staticmethod
    def get_referee_by_user_id(user_id: str):
        """Get referee details by user ID."""
        return execute_query("""
            SELECT r.*, u.user_name, u.email, l.name as league_name,
                   r.licence_no as license_number,
                   r.years_of_experience as experience_years,
                   (
                       SELECT COUNT(*) 
                       FROM `match` m 
                       WHERE m.referee_ID = r.referee_ID AND m.status = 'completed'
                   ) as total_matches
            FROM referee r
            JOIN user u ON r.user_ID = u.user_ID
            JOIN league l ON r.league_ID = l.league_ID
            WHERE r.user_ID = %s
        """, [user_id], fetch_one=True)
    
    # =====================================================
    # ASSIGNED MATCHES
    # =====================================================
    
    @staticmethod
    def get_assigned_matches(user_id: str, include_past: bool = True, season_number: int = None):
        """Get all matches assigned to this referee, optionally filtered by season."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        sql = """
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name,
                   l.name as league_name,
                   s.season_number
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            JOIN season s ON m.season_ID = s.season_ID
            JOIN league l ON s.league_ID = l.league_ID
            WHERE m.referee_ID = %s
        """

        params = [referee['referee_ID']]

        # Filter by season if provided
        if season_number is not None:
            sql += " AND s.season_number = %s"
            params.append(season_number)

        # If requesting only upcoming/non-past matches, exclude completed matches
        # and exclude today's matches (they are returned separately by get_todays_matches)
        if not include_past:
            sys_date = RefereeModel.get_system_date()
            sql += " AND m.status != 'completed'"
            sql += " AND NOT (m.match_day = %s AND m.match_month = %s AND m.match_year = %s)"
            params.extend([sys_date['day'], sys_date['month'], sys_date['year']])

        sql += " ORDER BY m.match_year DESC, m.match_month DESC, m.match_day DESC"

        return execute_query(sql, params), None
    
    @staticmethod
    def get_todays_matches(user_id: str):
        """Get matches assigned to referee for today."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        sys_date = RefereeModel.get_system_date()
        
        return execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.referee_ID = %s 
              AND m.match_day = %s AND m.match_month = %s AND m.match_year = %s
              AND m.status NOT IN ('completed', 'in_progress')
        """, [referee['referee_ID'], sys_date['day'], sys_date['month'], sys_date['year']]), None
    
    # =====================================================
    # MATCH REPORTING
    # =====================================================
    
    @staticmethod
    def get_match_details(user_id: str, match_id: str):
        """Get full match details including lineups for reporting."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        # Check match is assigned to this referee
        match = execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.match_ID = %s AND m.referee_ID = %s
        """, [match_id, referee['referee_ID']], fetch_one=True)
        
        if not match:
            return None, "Match not found or not assigned to you"
        
        # Get lineups
        home_lineup = execute_query("""
            SELECT ml.*, p.player_ID, u.user_name, p.position
            FROM match_lineup ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE ml.match_ID = %s AND ml.team_ID = %s
            ORDER BY ml.position_order
        """, [match_id, match['home_team_ID']])
        
        away_lineup = execute_query("""
            SELECT ml.*, p.player_ID, u.user_name, p.position
            FROM match_lineup ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE ml.match_ID = %s AND ml.team_ID = %s
            ORDER BY ml.position_order
        """, [match_id, match['away_team_ID']])
        
        # Get events if already started reporting
        events = execute_query("""
            SELECT me.event_ID, me.event_type, me.event_minute, me.description,
                   u.user_name as player_name, t.name as team_name,
                   me.player_ID, me.team_ID, me.event_minute as minute
            FROM match_event me
            LEFT JOIN player p ON me.player_ID = p.player_ID
            LEFT JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON me.team_ID = t.team_ID
            WHERE me.match_ID = %s
            ORDER BY me.event_minute
        """, [match_id])
        
        # Get ALL players from both teams (for substitutions)
        home_squad = execute_query("""
            SELECT p.player_ID, u.user_name, p.position, p.jersey_number,
                   ht.name as team_name, p.is_injured, p.is_suspended,
                   IF(ml.player_ID IS NOT NULL, 1, 0) as in_lineup
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team ht ON p.team_ID = ht.team_ID
            LEFT JOIN match_lineup ml ON ml.player_ID = p.player_ID AND ml.match_ID = %s
            WHERE p.team_ID = %s
            ORDER BY p.jersey_number
        """, [match_id, match['home_team_ID']])
        
        away_squad = execute_query("""
            SELECT p.player_ID, u.user_name, p.position, p.jersey_number,
                   at.name as team_name, p.is_injured, p.is_suspended,
                   IF(ml.player_ID IS NOT NULL, 1, 0) as in_lineup
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team at ON p.team_ID = at.team_ID
            LEFT JOIN match_lineup ml ON ml.player_ID = p.player_ID AND ml.match_ID = %s
            WHERE p.team_ID = %s
            ORDER BY p.jersey_number
        """, [match_id, match['away_team_ID']])
        
        # Combine all players for event recording
        all_players = (home_squad or []) + (away_squad or [])
        
        return {
            'match': match,
            'home_lineup': home_lineup,
            'away_lineup': away_lineup,
            'home_squad': home_squad,
            'away_squad': away_squad,
            'players': all_players,
            'events': events
        }, None
    
    @staticmethod
    @transaction.atomic
    def add_match_event(user_id: str, match_id: str, event_type: str, 
                        event_minute: int, player_id: str = None,
                        secondary_player_id: str = None, description: str = None):
        """
        Add an event to a match.
        
        Event types:
        - goal: player_id = scorer, secondary_player_id = assister (optional)
        - yellow_card: player_id = player receiving card
        - red_card: player_id = player receiving card (causes suspension)
        - substitution: player_id = player out, secondary_player_id = player in
        - injury: player_id = injured player
        - corner: player_id = player taking corner (optional)
        - throw_in: player_id = player taking throw (optional)
        """
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        # Validate match
        match = execute_query("""
            SELECT * FROM `match` WHERE match_ID = %s AND referee_ID = %s
        """, [match_id, referee['referee_ID']], fetch_one=True)
        
        if not match:
            return None, "Match not found or not assigned to you"
        
        if match['status'] == 'completed':
            return None, "Match already finalized"
        
        # Check match is today
        sys_date = RefereeModel.get_system_date()
        if (match['match_day'] != sys_date['day'] or 
            match['match_month'] != sys_date['month'] or 
            match['match_year'] != sys_date['year']):
            return None, "Can only report events for today's matches"
        
        # Validate player is in lineup (for player-specific events)
        if player_id:
            in_lineup = execute_query("""
                SELECT * FROM match_lineup 
                WHERE match_ID = %s AND player_ID = %s
            """, [match_id, player_id], fetch_one=True)
            
            if not in_lineup:
                return None, "Player not in match lineup"
            
            # Check player hasn't been substituted out or sent off
            player_out = execute_query("""
                SELECT * FROM match_event
                WHERE match_ID = %s AND player_ID = %s
                  AND event_type IN ('substitution', 'red_card')
                  AND event_minute <= %s
            """, [match_id, player_id, event_minute], fetch_one=True)
            
            if player_out and event_type not in ['substitution', 'red_card', 'injury']:
                return None, "Player already off the pitch"
        
        # Validate cards
        if event_type in ['yellow_card', 'red_card']:
            # Check max 1 yellow, 1 red per player per match
            existing_cards = execute_query("""
                SELECT event_type FROM match_event
                WHERE match_ID = %s AND player_ID = %s AND event_type = %s
            """, [match_id, player_id, event_type])
            
            if existing_cards:
                return None, f"Player already has a {event_type.replace('_', ' ')} in this match"
        
        event_id = f"EVT{uuid.uuid4().hex[:8].upper()}"
        
        # Get team_ID for the player
        team_id = None
        if player_id:
            player = execute_query("SELECT team_ID FROM player WHERE player_ID = %s", [player_id], fetch_one=True)
            if player:
                team_id = player['team_ID']
        
        with connection.cursor() as cursor:
            # Insert event
            cursor.execute("""
                INSERT INTO match_event (event_ID, match_ID, event_type, event_minute,
                                        player_ID, team_ID, related_player_ID, description)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, [event_id, match_id, event_type, event_minute,
                  player_id, team_id, secondary_player_id, description])
            
            # Handle goal scoring
            if event_type == 'goal':
                # Determine which team scored
                if team_id:
                    if player['team_ID'] == match['home_team_ID']:
                        cursor.execute("UPDATE `match` SET home_score = home_score + 1 WHERE match_ID = %s", [match_id])
                    else:
                        cursor.execute("UPDATE `match` SET away_score = away_score + 1 WHERE match_ID = %s", [match_id])
            
            # Handle injury - mark player as injured (medical staff will set details)
            if event_type == 'injury':
                cursor.execute("""
                    UPDATE player SET is_injured = TRUE, injury_description = %s
                    WHERE player_ID = %s
                """, [description, player_id])
            
            # Handle red card - suspend player for next match
            if event_type == 'red_card' and player_id:
                cursor.execute("""
                    UPDATE player SET is_suspended = TRUE
                    WHERE player_ID = %s
                """, [player_id])
                
                # Find the player's team's NEXT scheduled match in the same season
                # If this is the last match of the season, next_match will be None
                # and player will just have is_suspended flag set (no error thrown)
                cursor.execute("""
                    SELECT match_ID, home_team_ID, away_team_ID
                    FROM `match`
                    WHERE season_ID = %s
                      AND (home_team_ID = %s OR away_team_ID = %s)
                      AND status IN ('scheduled', 'lineup_pending', 'lineup_submitted')
                      AND (
                          (match_year > %s) OR
                          (match_year = %s AND match_month > %s) OR
                          (match_year = %s AND match_month = %s AND match_day > %s)
                      )
                    ORDER BY match_year, match_month, match_day
                    LIMIT 1
                """, [match['season_ID'], team_id, team_id, 
                      match['match_year'], match['match_year'], match['match_month'],
                      match['match_year'], match['match_month'], match['match_day']])
                
                next_match = cursor.fetchone()
                if next_match:
                    # Add player to next match's suspended list
                    next_match_id = next_match[0]
                    next_home_team = next_match[1]
                    
                    # Determine which column to update
                    if team_id == next_home_team:
                        column = 'home_suspended_players'
                    else:
                        column = 'away_suspended_players'
                    
                    # Get current suspended list
                    cursor.execute(f"""
                        SELECT {column} FROM `match` WHERE match_ID = %s
                    """, [next_match_id])
                    current_result = cursor.fetchone()
                    current_list = current_result[0] if current_result and current_result[0] else ''
                    
                    # Add player to suspended list if not already there
                    suspended_ids = [x for x in current_list.split(',') if x] if current_list else []
                    if player_id not in suspended_ids:
                        suspended_ids.append(player_id)
                    
                    # Update the match with new suspended list
                    cursor.execute(f"""
                        UPDATE `match` SET {column} = %s WHERE match_ID = %s
                    """, [','.join(suspended_ids), next_match_id])
                # else: No next match found (last match of season) - player just stays is_suspended=1
        
        return {'event_ID': event_id}, None
    
    @staticmethod
    def delete_match_event(user_id: str, event_id: str):
        """Delete a match event (before match is finalized)."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        event = execute_query("""
            SELECT me.*, m.status, m.referee_ID, m.home_team_ID, m.match_ID
            FROM match_event me
            JOIN `match` m ON me.match_ID = m.match_ID
            WHERE me.event_ID = %s
        """, [event_id], fetch_one=True)
        
        if not event:
            return None, "Event not found"
        
        if event['referee_ID'] != referee['referee_ID']:
            return None, "Not your match"
        
        if event['status'] == 'completed':
            return None, "Match already finalized"
        
        with connection.cursor() as cursor:
            # Reverse goal if necessary
            if event['event_type'] == 'goal':
                player = execute_query("SELECT team_ID FROM player WHERE player_ID = %s", 
                                       [event['player_ID']], fetch_one=True)
                if player:
                    if player['team_ID'] == event['home_team_ID']:
                        cursor.execute("UPDATE `match` SET home_score = home_score - 1 WHERE match_ID = %s", 
                                       [event['match_ID']])
                    else:
                        cursor.execute("UPDATE `match` SET away_score = away_score - 1 WHERE match_ID = %s", 
                                       [event['match_ID']])
            
            # Reverse red card suspension
            if event['event_type'] == 'red_card':
                cursor.execute("UPDATE player SET is_suspended = FALSE WHERE player_ID = %s", 
                               [event['player_ID']])
            
            # Reverse injury
            if event['event_type'] == 'injury':
                cursor.execute("""
                    UPDATE player SET is_injured = FALSE, injury_description = NULL
                    WHERE player_ID = %s
                """, [event['player_ID']])
            
            cursor.execute("DELETE FROM match_event WHERE event_ID = %s", [event_id])
        
        return {'success': True}, None
    
    @staticmethod
    @transaction.atomic
    def finalize_match(user_id: str, match_id: str):
        """
        Finalize a match - calculate scores, update standings, and mark as completed.
        This should be called after all events have been entered.
        
        Awards points: Winner gets 3, Loser gets 0, Draw gets 1 each
        Updates coach win rate statistics
        """
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        match = execute_query("""
            SELECT * FROM `match` WHERE match_ID = %s AND referee_ID = %s
        """, [match_id, referee['referee_ID']], fetch_one=True)
        
        if not match:
            return None, "Match not found or not assigned to you"
        
        if match['status'] == 'completed':
            return None, "Match already finalized"
        
        # Check match is today
        sys_date = RefereeModel.get_system_date()
        if (match['match_day'] != sys_date['day'] or 
            match['match_month'] != sys_date['month'] or 
            match['match_year'] != sys_date['year']):
            return None, "Can only finalize today's matches"
        
        # Calculate final score from goal events
        goal_events = execute_query("""
            SELECT 
                me.player_ID,
                p.team_ID
            FROM match_event me
            JOIN player p ON me.player_ID = p.player_ID
            WHERE me.match_ID = %s AND me.event_type = 'goal'
        """, [match_id])
        
        home_score = sum(1 for g in goal_events if g['team_ID'] == match['home_team_ID'])
        away_score = sum(1 for g in goal_events if g['team_ID'] == match['away_team_ID'])
        
        # Determine winner and award points (handled by league_standings view automatically)
        # Winner: 3 points, Loser: 0 points, Draw: 1 point each
        if home_score > away_score:
            result = "home_win"
        elif away_score > home_score:
            result = "away_win"
        else:
            result = "draw"
        
        with connection.cursor() as cursor:
            # Update match with final score and status
            cursor.execute("""
                UPDATE `match` 
                SET home_score = %s, 
                    away_score = %s, 
                    status = 'completed' 
                WHERE match_ID = %s
            """, [home_score, away_score, match_id])
            
            # Clear suspensions for players who served their 1-match ban
            # Players whose team just played this match have served their suspension
            # BUT exclude players who got a red card in THIS match (they need to serve next match)
            cursor.execute("""
                UPDATE player 
                SET is_suspended = FALSE 
                WHERE (team_ID = %s OR team_ID = %s) 
                  AND is_suspended = TRUE
                  AND player_ID NOT IN (
                      SELECT player_ID FROM match_event 
                      WHERE match_ID = %s AND event_type = 'red_card' AND player_ID IS NOT NULL
                  )
            """, [match['home_team_ID'], match['away_team_ID'], match_id])
        
        return {
            'success': True,
            'result': result,
            'final_score': {
                'home_score': home_score,
                'away_score': away_score
            },
            'points_awarded': {
                'home': 3 if result == 'home_win' else (1 if result == 'draw' else 0),
                'away': 3 if result == 'away_win' else (1 if result == 'draw' else 0)
            }
        }, None
    
    # =====================================================
    # STANDINGS
    # =====================================================
    
    @staticmethod
    def get_league_standings(user_id: str):
        """Get league standings for referee's league."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        if not referee['league_ID']:
            return None, "Referee not assigned to a league"
        
        from .admin_model import AdminModel
        return AdminModel.get_standings(referee['league_ID']), None
    
    # =====================================================
    # STATISTICS & HISTORY
    # =====================================================
    
    @staticmethod
    def get_referee_stats(user_id: str):
        """Get referee's statistics."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        stats = execute_query("""
            SELECT 
                COUNT(*) as total_matches,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as matches_refereed,
                SUM(CASE WHEN status != 'completed' THEN 1 ELSE 0 END) as upcoming_matches
            FROM `match`
            WHERE referee_ID = %s
        """, [referee['referee_ID']], fetch_one=True)
        
        # Get cards given
        cards = execute_query("""
            SELECT 
                SUM(CASE WHEN me.event_type = 'yellow_card' THEN 1 ELSE 0 END) as yellow_cards,
                SUM(CASE WHEN me.event_type = 'red_card' THEN 1 ELSE 0 END) as red_cards
            FROM match_event me
            JOIN `match` m ON me.match_ID = m.match_ID
            WHERE m.referee_ID = %s
        """, [referee['referee_ID']], fetch_one=True)
        
        return {
            'referee': referee,
            'statistics': {
                **stats,
                **cards
            }
        }, None
