"""
Player Model
Handles all player operations: profile, stats, transfers, training responses.
"""
from datetime import date
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection


class PlayerModel(BaseModel):
    """Model for player operations."""
    
    @staticmethod
    def get_player_by_user_id(user_id: str):
        """Get player details by user ID."""
        return execute_query("""
            SELECT p.*, u.user_name, u.email,
                   t.name as team_name, t.league_ID,
                   l.name as league_name,
                   pc.contract_ID, pc.end_day, pc.end_month, pc.end_year, pc.wage
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            LEFT JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN player_contract pc ON p.player_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE p.user_ID = %s
        """, [user_id], fetch_one=True)
    
    # =====================================================
    # PROFILE & STATUS
    # =====================================================
    
    @staticmethod
    def get_profile(user_id: str):
        """Get full player profile including injury and card status."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        # Get suspension info if suspended
        suspension_info = None
        if player['is_suspended']:
            suspension_info = {
                'suspended_until_match': "Next match"  # Will be cleared after next match
            }
        
        # Get injury info if injured
        injury_info = None
        if player['is_injured']:
            injury_info = {
                'injury_description': player.get('injury_description'),
                'recovery_day': player.get('injury_recovery_day'),
                'recovery_month': player.get('injury_recovery_month'),
                'recovery_year': player.get('injury_recovery_year')
            }
        
        return {
            'player': player,
            'suspension_info': suspension_info,
            'injury_info': injury_info
        }, None
    
    @staticmethod
    def get_my_statistics(user_id: str, season_id: str = None):
        """Get player's match statistics with season rating (same algorithm as admin page)."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        # Determine which season to use
        if not season_id:
            # Get current active season for player's team's league
            current_season = execute_query("""
                SELECT s.season_ID 
                FROM season s
                JOIN team t ON s.league_ID = t.league_ID
                WHERE t.team_ID = %s AND s.is_started = TRUE
                ORDER BY s.season_number DESC LIMIT 1
            """, [player['team_ID']], fetch_one=True)
            
            if current_season:
                season_id = current_season['season_ID']
        
        # Get total matches in season for consistency calculation
        total_matches_result = execute_query("""
            SELECT COUNT(*) as total FROM `match` 
            WHERE season_ID = %s AND status = 'completed'
        """, [season_id], fetch_one=True) if season_id else {'total': 1}
        
        total_season_matches = total_matches_result['total'] if total_matches_result else 1
        total_season_matches = max(total_season_matches, 1)  # Avoid division by zero
        
        # Get stats from match events and lineup
        sql = """
            SELECT 
                COUNT(DISTINCT ml.match_ID) as matches_played,
                SUM(CASE WHEN ml.is_starter = 1 THEN 1 ELSE 0 END) as matches_started,
                COALESCE(SUM(CASE WHEN me.event_type = 'goal' THEN 1 ELSE 0 END), 0) as goals,
                COALESCE(SUM(CASE WHEN me.event_type = 'assist' THEN 1 ELSE 0 END), 0) as assists,
                COALESCE(SUM(CASE WHEN me.event_type = 'yellow_card' THEN 1 ELSE 0 END), 0) as yellow_cards,
                COALESCE(SUM(CASE WHEN me.event_type = 'red_card' THEN 1 ELSE 0 END), 0) as red_cards,
                COALESCE(SUM(CASE WHEN me.event_type = 'corner' THEN 1 ELSE 0 END), 0) as corners,
                COALESCE(SUM(CASE WHEN me.event_type = 'throw_in' THEN 1 ELSE 0 END), 0) as throw_ins
            FROM match_lineup ml
            JOIN `match` m ON ml.match_ID = m.match_ID
            LEFT JOIN match_event me ON ml.match_ID = me.match_ID AND ml.player_ID = me.player_ID
            WHERE ml.player_ID = %s AND m.status = 'completed'
        """
        params = [player['player_ID']]
        
        if season_id:
            sql += " AND m.season_ID = %s"
            params.append(season_id)
        
        stats = execute_query(sql, params, fetch_one=True)
        
        # If no stats found (player never played), create empty stats dictionary
        if not stats:
            stats = {
                'matches_played': 0,
                'goals': 0,
                'assists': 0,
                'yellow_cards': 0,
                'red_cards': 0,
                'corners': 0,
                'throw_ins': 0,
                'avg_rating': 0.0
            }
        else:
            # Convert Decimal to int for JSON serialization
            matches_played = int(stats['matches_played'] or 0)
            matches_started = int(stats['matches_started'] or 0)
            total_goals = int(stats['goals'] or 0)
            total_assists = int(stats['assists'] or 0)
            yellow_cards = int(stats['yellow_cards'] or 0)
            red_cards = int(stats['red_cards'] or 0)
            corners = int(stats['corners'] or 0)
            throw_ins = int(stats['throw_ins'] or 0)
            
            # Calculate season rating using same algorithm as admin page
            # Algorithm: Base 5.0 + Performance + Consistency + Discipline (scale 1-10)
            avg_rating = 0.0
            if matches_played > 0:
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
                avg_rating = round(rating, 2)
            
            stats = {
                'matches_played': matches_played,
                'goals': total_goals,
                'assists': total_assists,
                'yellow_cards': yellow_cards,
                'red_cards': red_cards,
                'corners': corners,
                'throw_ins': throw_ins,
                'avg_rating': avg_rating
            }
        
        return {
            'player_ID': player['player_ID'],
            'player_name': player['user_name'],
            'statistics': stats
        }, None
    
    @staticmethod
    def get_match_history(user_id: str, limit: int = 20):
        """Get player's recent match history with events."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        matches = execute_query("""
            SELECT DISTINCT m.*, 
                   ht.name as home_team_name, at.name as away_team_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            JOIN match_lineup ml ON m.match_ID = ml.match_ID AND ml.player_ID = %s
            WHERE m.status = 'completed'
            ORDER BY m.match_year DESC, m.match_month DESC, m.match_day DESC
            LIMIT %s
        """, [player['player_ID'], limit])
        
        result = []
        for match in matches:
            events = execute_query("""
                SELECT * FROM match_event
                WHERE match_ID = %s AND player_ID = %s
            """, [match['match_ID'], player['player_ID']])
            
            result.append({
                **match,
                'player_events': events
            })
        
        return result, None
    
    # =====================================================
    # TRANSFER RESPONSES
    # =====================================================
    
    @staticmethod
    def get_pending_offers(user_id: str):
        """Get pending transfer offers for the player (free agent)."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        if player['team_ID']:
            return None, "You are not a free agent. Transfer offers are handled by your coach."
        
        offers = execute_query("""
            SELECT o.*, t.name as offering_team_name, t.budget as team_budget,
                   l.name as league_name
            FROM transfer_offer o
            JOIN team t ON o.offering_team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            WHERE o.player_ID = %s AND o.status = 'pending'
            ORDER BY o.offered_price DESC
        """, [player['player_ID']])
        
        return offers, None
    
    @staticmethod
    def respond_to_offer(user_id: str, offer_id: str, accept: bool):
        """Accept or reject a transfer offer (for free agents)."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        if player['team_ID']:
            return None, "You are not a free agent"
        
        offer = execute_query("""
            SELECT * FROM transfer_offer
            WHERE offer_ID = %s AND player_ID = %s AND status = 'pending'
        """, [offer_id, player['player_ID']], fetch_one=True)
        
        if not offer:
            return None, "Offer not found or not pending"
        
        if accept:
            # Import here to avoid circular import
            from .coach_model import CoachModel
            return CoachModel._complete_transfer(offer)
        else:
            with connection.cursor() as cursor:
                cursor.execute("""
                    UPDATE transfer_offer SET status = 'rejected' WHERE offer_ID = %s
                """, [offer_id])
            
            return {'success': True, 'message': 'Offer rejected'}, None
    
    # =====================================================
    # TRAINING RESPONSES
    # =====================================================
    
    @staticmethod
    def get_training_invitations(user_id: str):
        """Get all training participations (invited, accepted, declined)."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        # Get all training participations for this player
        invitations = execute_query("""
            SELECT tp.*, t.training_day, t.training_month, t.training_year,
                   t.training_time, t.training_type, t.description, t.duration_minutes,
                   t.status as training_status,
                   u.user_name as coach_name
            FROM training_participation tp
            JOIN training t ON tp.training_ID = t.training_ID
            JOIN coach c ON t.coach_ID = c.coach_ID
            JOIN user u ON c.user_ID = u.user_ID
            WHERE tp.player_ID = %s AND t.status != 'cancelled'
            ORDER BY t.training_year DESC, t.training_month DESC, t.training_day DESC
        """, [player['player_ID']])
        
        return invitations, None
    
    @staticmethod
    def respond_to_training(user_id: str, participation_id: str, accept: bool):
        """Accept or decline a training invitation."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        participation = execute_query("""
            SELECT tp.*, t.training_day, t.training_month, t.training_year
            FROM training_participation tp
            JOIN training t ON tp.training_ID = t.training_ID
            WHERE tp.participation_ID = %s AND tp.player_ID = %s AND tp.status = 'invited'
        """, [participation_id, player['player_ID']], fetch_one=True)
        
        if not participation:
            return None, "Invitation not found or already responded"
        
        # Check training is still in future
        sys_date = PlayerModel.get_system_date()
        training_date = date(participation['training_year'], participation['training_month'], participation['training_day'])
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if training_date <= current_date:
            return None, "Training date has passed"
        
        status = 'accepted' if accept else 'declined'
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE training_participation SET status = %s WHERE participation_ID = %s
            """, [status, participation_id])
        
        return {'success': True, 'status': status}, None
    
    # =====================================================
    # FIXTURES & STANDINGS (VIEW ONLY)
    # =====================================================
    
    @staticmethod
    def get_team_fixtures(user_id: str):
        """Get fixtures for player's team with lineup status."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        if not player['team_ID']:
            return None, "You are not in a team"
        
        # Get all fixtures
        fixtures = execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name,
                   CASE WHEN m.home_team_ID = %s THEN 'home' ELSE 'away' END as team_side,
                   (SELECT COUNT(*) FROM match_lineup ml 
                    WHERE ml.match_ID = m.match_ID AND ml.player_ID = %s) > 0 as in_lineup
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.home_team_ID = %s OR m.away_team_ID = %s
            ORDER BY m.match_year, m.match_month, m.match_day
        """, [player['team_ID'], player['player_ID'], player['team_ID'], player['team_ID']])
        
        return fixtures, None
    
    @staticmethod
    def get_league_standings(user_id: str):
        """Get league standings for player's league."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        if not player['league_ID']:
            return None, "You are not in a team"
        
        from .admin_model import AdminModel
        return AdminModel.get_standings(player['league_ID']), None
    
    # =====================================================
    # MARKET (VIEW ONLY)
    # =====================================================
    
    @staticmethod
    def view_market_status(user_id: str):
        """View player's own market status (if listed)."""
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        listing = execute_query("""
            SELECT * FROM market_listing
            WHERE player_ID = %s AND is_active = TRUE
        """, [player['player_ID']], fetch_one=True)
        
        offers = []
        if listing:
            offers = execute_query("""
                SELECT o.*, t.name as offering_team_name
                FROM transfer_offer o
                JOIN team t ON o.offering_team_ID = t.team_ID
                WHERE o.listing_ID = %s AND o.status = 'pending'
            """, [listing['listing_ID']])
        
        return {
            'listing': listing,
            'offers': offers
        }, None
    
    @staticmethod
    def set_market_value(user_id: str, market_value: float):
        """
        Set the player's market value (free agents only).
        This becomes the asking price on their marketplace listing.
        """
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        if player['team_ID']:
            return None, "Only free agents can set their own market value. Your coach manages marketplace access."
        
        if market_value <= 0:
            return None, "Market value must be positive"
        
        with connection.cursor() as cursor:
            # Update player's market value
            cursor.execute("""
                UPDATE player SET market_value = %s WHERE player_ID = %s
            """, [market_value, player['player_ID']])
            
            # Update any active listing's asking price
            cursor.execute("""
                UPDATE market_listing 
                SET asking_price = %s 
                WHERE player_ID = %s AND is_active = TRUE
            """, [market_value, player['player_ID']])
        
        return {'success': True, 'market_value': market_value}, None
    
    @staticmethod
    def get_marketplace_status(user_id: str):
        """
        Get marketplace status and appropriate message for player dashboard.
        Returns:
        - For free agents: listing info, offers, can set market value
        - For contracted players: message to consult coach
        """
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        # Contracted player - no marketplace access
        if player['team_ID']:
            # Check if there are any pending offers for this player (even if contracted)
            pending_offers_count = execute_query("""
                SELECT COUNT(*) as count FROM transfer_offer
                WHERE player_ID = %s AND status = 'pending'
            """, [player['player_ID']], fetch_one=True)
            
            has_pending_offers = pending_offers_count and pending_offers_count['count'] > 0
            
            return {
                'has_team': True,
                'can_access_marketplace': False,
                'message': "Incoming offers for transferring you are directed to your coach. Contact your coach to see offer details.",
                'has_pending_offers': has_pending_offers,
                'team_name': player['team_name'],
                'listing': None,
                'offers': []
            }, None
        
        # Free agent - full marketplace access
        listing = execute_query("""
            SELECT * FROM market_listing
            WHERE player_ID = %s AND is_active = TRUE
        """, [player['player_ID']], fetch_one=True)
        
        # Get detailed offers with coach and team info
        offers = []
        if listing:
            offers = execute_query("""
                SELECT o.*, t.name as offering_team_name, t.budget as team_budget,
                       l.name as league_name, u.user_name as coach_name
                FROM transfer_offer o
                JOIN team t ON o.offering_team_ID = t.team_ID
                JOIN league l ON t.league_ID = l.league_ID
                JOIN coach c ON c.team_ID = t.team_ID
                JOIN user u ON c.user_ID = u.user_ID
                WHERE o.player_ID = %s AND o.status = 'pending'
                ORDER BY o.offered_price DESC
            """, [player['player_ID']])
        
        return {
            'has_team': False,
            'can_access_marketplace': True,
            'message': "You are a free agent. You can set your market value and review incoming offers.",
            'market_value': float(player['market_value']) if player['market_value'] else 0,
            'listing': listing,
            'offers': offers or []
        }, None
    
    @staticmethod
    def accept_marketplace_offer(user_id: str, offer_id: str):
        """
        Accept a transfer offer (for free agents only).
        Validates off-season requirement for the offering team's league.
        """
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        if player['team_ID']:
            return None, "You are not a free agent. Transfer offers are handled by your coach."
        
        offer = execute_query("""
            SELECT o.*, t.name as team_name, t.league_ID
            FROM transfer_offer o
            JOIN team t ON o.offering_team_ID = t.team_ID
            WHERE o.offer_ID = %s AND o.player_ID = %s AND o.status = 'pending'
        """, [offer_id, player['player_ID']], fetch_one=True)
        
        if not offer:
            return None, "Offer not found or not pending"
        
        # Check if offering team's league is in off-season
        season = execute_query("""
            SELECT * FROM season 
            WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE
        """, [offer['league_ID']], fetch_one=True)
        
        if season:
            return None, "Cannot complete transfer: The offering team's league season is in progress. Transfers are only allowed during off-season."
        
        # Complete the transfer
        from .coach_model import CoachModel
        return CoachModel._complete_transfer(offer)
    
    # =====================================================
    # TRAINING ATTENDANCE STATISTICS
    # =====================================================
    
    @staticmethod
    def get_training_attendance_stats(user_id: str):
        """
        Get player's overall training attendance statistics (team-independent).
        
        Logic (CORRECTED):
        - Only count trainings where the training date has PASSED
        - Attended = tp.attended = TRUE (set by trigger after training date passes)
        - Not Attended = declined or no_response (training date passed)
        
        Attendance % = attended / total_past_trainings
        """
        player = PlayerModel.get_player_by_user_id(user_id)
        if not player:
            return None, "Player not found"
        
        # Get system date to compare with training dates
        sys_date = PlayerModel.get_system_date()
        
        # Only count trainings where the training date has passed
        stats = execute_query("""
            SELECT 
                -- Total trainings that have passed (for this player)
                COUNT(tp.participation_ID) as total_past_trainings,
                -- Attended = trigger sets this to TRUE after training date passes for accepted
                SUM(CASE WHEN tp.attended = TRUE THEN 1 ELSE 0 END) as attended_count,
                -- Accepted count (for display, includes future)
                SUM(CASE WHEN tp.status = 'accepted' THEN 1 ELSE 0 END) as accepted_count,
                -- Declined count
                SUM(CASE WHEN tp.status = 'declined' THEN 1 ELSE 0 END) as declined_count,
                -- No response count (only past trainings)
                SUM(CASE WHEN tp.status = 'no_response' THEN 1 ELSE 0 END) as no_response_count
            FROM training_participation tp
            JOIN training t ON tp.training_ID = t.training_ID
            WHERE tp.player_ID = %s
              AND (t.training_year < %s 
                   OR (t.training_year = %s AND t.training_month < %s)
                   OR (t.training_year = %s AND t.training_month = %s AND t.training_day <= %s))
        """, [player['player_ID'],
              sys_date['year'], sys_date['year'], sys_date['month'], 
              sys_date['year'], sys_date['month'], sys_date['day']], fetch_one=True)
        
        total_past = int(stats['total_past_trainings'] or 0)
        attended = int(stats['attended_count'] or 0)
        accepted = int(stats['accepted_count'] or 0)
        declined = int(stats['declined_count'] or 0)
        no_response = int(stats['no_response_count'] or 0)
        
        # Attendance percentage based on past trainings only
        attendance_percentage = (attended / total_past * 100) if total_past > 0 else 0
        
        return {
            'total_invitations': total_past,
            'attended_count': attended,
            'accepted_count': accepted,
            'declined_count': declined,
            'no_response_count': no_response,
            'attendance_percentage': round(attendance_percentage, 1)
        }, None

