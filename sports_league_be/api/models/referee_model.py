"""
Referee Model
Handles all referee operations: match reporting, event logging.
"""
import uuid
from datetime import date
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection


class RefereeModel(BaseModel):
    """Model for referee operations."""
    
    @staticmethod
    def get_referee_by_user_id(user_id: str):
        """Get referee details by user ID."""
        return execute_query("""
            SELECT r.*, u.user_name, u.email, l.name as league_name
            FROM referee r
            JOIN user u ON r.user_ID = u.user_ID
            JOIN league l ON r.league_ID = l.league_ID
            WHERE r.user_ID = %s
        """, [user_id], fetch_one=True)
    
    # =====================================================
    # ASSIGNED MATCHES
    # =====================================================
    
    @staticmethod
    def get_assigned_matches(user_id: str, include_past: bool = True):
        """Get all matches assigned to this referee."""
        referee = RefereeModel.get_referee_by_user_id(user_id)
        if not referee:
            return None, "Referee not found"
        
        sql = """
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name,
                   s.season_number
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            JOIN season s ON m.season_ID = s.season_ID
            WHERE m.referee_ID = %s
        """
        
        if not include_past:
            sql += " AND m.status != 'completed'"
        
        sql += " ORDER BY m.match_year, m.match_month, m.match_day"
        
        return execute_query(sql, [referee['referee_ID']]), None
    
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
            SELECT me.*, u.user_name as player_name
            FROM match_event me
            LEFT JOIN player p ON me.player_ID = p.player_ID
            LEFT JOIN user u ON p.user_ID = u.user_ID
            WHERE me.match_ID = %s
            ORDER BY me.event_minute
        """, [match_id])
        
        return {
            'match': match,
            'home_lineup': home_lineup,
            'away_lineup': away_lineup,
            'events': events
        }, None
    
    @staticmethod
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
        
        with connection.cursor() as cursor:
            # Insert event
            cursor.execute("""
                INSERT INTO match_event (event_ID, match_ID, event_type, event_minute,
                                        player_ID, secondary_player_ID, description)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, [event_id, match_id, event_type, event_minute,
                  player_id, secondary_player_id, description])
            
            # Handle goal scoring
            if event_type == 'goal':
                # Determine which team scored
                player = execute_query("SELECT team_ID FROM player WHERE player_ID = %s", [player_id], fetch_one=True)
                if player:
                    if player['team_ID'] == match['home_team_ID']:
                        cursor.execute("UPDATE `match` SET home_score = home_score + 1 WHERE match_ID = %s", [match_id])
                    else:
                        cursor.execute("UPDATE `match` SET away_score = away_score + 1 WHERE match_ID = %s", [match_id])
            
            # Handle red card - mark player as suspended
            if event_type == 'red_card':
                cursor.execute("UPDATE player SET is_suspended = TRUE WHERE player_ID = %s", [player_id])
            
            # Handle injury - mark player as injured (medical staff will set details)
            if event_type == 'injury':
                cursor.execute("""
                    UPDATE player SET is_injured = TRUE, injury_description = %s
                    WHERE player_ID = %s
                """, [description, player_id])
        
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
    def finalize_match(user_id: str, match_id: str):
        """
        Finalize a match - mark as played.
        This should be called after all events have been entered.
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
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE `match` SET status = 'completed' WHERE match_ID = %s
            """, [match_id])
        
        return {
            'success': True,
            'final_score': {
                'home_score': match['home_score'],
                'away_score': match['away_score']
            }
        }, None
    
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
