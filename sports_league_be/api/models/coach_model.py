"""
Coach Model
Handles all coach operations: squad management, transfers, lineups, training.
"""
import uuid
from datetime import date, timedelta
from .db_utils import execute_query
from .base_model import BaseModel
from django.db import connection


class CoachModel(BaseModel):
    """Model for coach operations."""
    
    @staticmethod
    def get_coach_by_user_id(user_id: str):
        """Get coach details by user ID."""
        return execute_query("""
            SELECT c.*, t.name as team_name, t.league_ID, t.budget,
                   l.name as league_name
            FROM coach c
            JOIN team t ON c.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            WHERE c.user_ID = %s
        """, [user_id], fetch_one=True)
    
    # =====================================================
    # SQUAD MANAGEMENT
    # =====================================================
    
    @staticmethod
    def get_squad(team_id: str):
        """Get all players in the team with match-based suspension status."""
        # First get all players
        players = execute_query("""
            SELECT p.*, u.user_name, u.email,
                   pc.contract_ID, pc.end_day, pc.end_month, pc.end_year, pc.wage,
                   (SELECT COUNT(*) FROM market_listing ml 
                    WHERE ml.player_ID = p.player_ID AND ml.is_active = TRUE) as is_listed
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN player_contract pc ON p.player_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE p.team_ID = %s
            ORDER BY p.position, u.user_name
        """, [team_id])
        
        # Get all upcoming matches for this team and check suspended players
        upcoming_matches = execute_query("""
            SELECT match_ID, home_team_ID, away_team_ID, 
                   home_suspended_players, away_suspended_players,
                   match_day, match_month, match_year
            FROM `match`
            WHERE (home_team_ID = %s OR away_team_ID = %s)
              AND status IN ('scheduled', 'lineup_pending', 'lineup_submitted', 'in_progress')
            ORDER BY match_year, match_month, match_day
        """, [team_id, team_id])
        
        # Build a set of all suspended player IDs across all upcoming matches
        suspended_in_matches = {}
        for match in upcoming_matches:
            if match['home_team_ID'] == team_id:
                suspended_str = match.get('home_suspended_players', '') or ''
            else:
                suspended_str = match.get('away_suspended_players', '') or ''
            
            for pid in [x.strip() for x in suspended_str.split(',') if x.strip()]:
                if pid not in suspended_in_matches:
                    suspended_in_matches[pid] = {
                        'match_day': match['match_day'],
                        'match_month': match['match_month'],
                        'match_year': match['match_year']
                    }
        
        # Add suspension info to each player
        result = []
        for player in players:
            player_dict = dict(player)
            if player['player_ID'] in suspended_in_matches:
                player_dict['is_suspended'] = True
                match_info = suspended_in_matches[player['player_ID']]
                player_dict['suspended_until_match'] = f"{match_info['match_day']}/{match_info['match_month']}/{match_info['match_year']}"
            else:
                player_dict['is_suspended'] = False
                player_dict['suspended_until_match'] = None
            result.append(player_dict)
        
        return result
    
    @staticmethod
    def release_player(coach_user_id: str, player_id: str):
        """
        Release a player from the team (coach dismisses player).
        Player becomes free agent and is auto-listed on market.
        Can be done during season.
        """
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check player belongs to coach's team
        player = execute_query("""
            SELECT p.*, u.user_name FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.player_ID = %s AND p.team_ID = %s
        """, [player_id, coach['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        sys_date = CoachModel.get_system_date()
        
        with connection.cursor() as cursor:
            # Deactivate contract
            cursor.execute("""
                UPDATE player_contract SET is_active = FALSE
                WHERE player_ID = %s AND team_ID = %s AND is_active = TRUE
            """, [player_id, coach['team_ID']])
            
            # Remove from team
            cursor.execute("UPDATE player SET team_ID = NULL WHERE player_ID = %s", [player_id])
            
            # Cancel any active listings for this player
            cursor.execute("""
                UPDATE market_listing SET is_active = FALSE
                WHERE player_ID = %s AND is_active = TRUE
            """, [player_id])
            
            # Auto-list on market as free agent
            listing_id = f"LST{uuid.uuid4().hex[:8].upper()}"
            cursor.execute("""
                INSERT INTO market_listing (listing_ID, player_ID, listing_type, asking_price, is_active, listed_day, listed_month, listed_year)
                VALUES (%s, %s, 'free_agent', %s, TRUE, %s, %s, %s)
            """, [listing_id, player_id, player['market_value'],
                  sys_date['day'], sys_date['month'], sys_date['year']])
        
        return {'success': True, 'message': f"Player {player['user_name']} released"}, None
    
    # =====================================================
    # TRANSFER MARKET
    # =====================================================
    
    @staticmethod
    def can_do_transfers(team_id: str):
        """Check if team's league season allows transfers."""
        # Get team's league
        team = execute_query("SELECT league_ID FROM team WHERE team_ID = %s", [team_id], fetch_one=True)
        if not team:
            return False, "Team not found"
        
        # Check if season is in progress
        season = execute_query("""
            SELECT * FROM season 
            WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE
            ORDER BY season_number DESC LIMIT 1
        """, [team['league_ID']], fetch_one=True)
        
        if season:
            # Season in progress - transfers NOT allowed
            return False, "Cannot make transfers while season is in progress"
        
        return True, None
    
    @staticmethod
    def list_player_for_sale(coach_user_id: str, player_id: str, asking_price: float):
        """List a player for sale on the market."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check transfer window
        can_transfer, error = CoachModel.can_do_transfers(coach['team_ID'])
        if not can_transfer:
            return None, error
        
        # Check player belongs to team
        player = execute_query("""
            SELECT * FROM player WHERE player_ID = %s AND team_ID = %s
        """, [player_id, coach['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        # Check not already listed
        existing = execute_query("""
            SELECT * FROM market_listing WHERE player_ID = %s AND is_active = TRUE
        """, [player_id], fetch_one=True)
        
        if existing:
            return None, "Player already listed on market"
        
        sys_date = CoachModel.get_system_date()
        listing_id = f"LST{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO market_listing (listing_ID, player_ID, listing_type, listed_by_team_ID, 
                                           asking_price, is_active, listed_day, listed_month, listed_year)
                VALUES (%s, %s, 'team_sale', %s, %s, TRUE, %s, %s, %s)
            """, [listing_id, player_id, coach['team_ID'], asking_price,
                  sys_date['day'], sys_date['month'], sys_date['year']])
        
        return {'listing_ID': listing_id}, None
    
    @staticmethod
    def remove_player_from_market(coach_user_id: str, player_id: str):
        """Remove a player from the market (cancel listing)."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check listing exists and belongs to coach's team
        listing = execute_query("""
            SELECT * FROM market_listing 
            WHERE player_ID = %s AND listed_by_team_ID = %s AND is_active = TRUE
        """, [player_id, coach['team_ID']], fetch_one=True)
        
        if not listing:
            return None, "Listing not found"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE market_listing SET is_active = FALSE WHERE listing_ID = %s
            """, [listing['listing_ID']])
            
            # Cancel any pending offers
            cursor.execute("""
                UPDATE transfer_offer SET status = 'cancelled'
                WHERE listing_ID = %s AND status = 'pending'
            """, [listing['listing_ID']])
        
        return {'success': True}, None
    
    @staticmethod
    def get_market_listings(league_id: str = None):
        """Get all active market listings."""
        sql = """
            SELECT ml.*, p.position, p.age, p.nationality, p.market_value as player_value,
                   u.user_name as player_name,
                   t.name as current_team_name, t.league_ID,
                   l.name as league_name
            FROM market_listing ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            LEFT JOIN league l ON t.league_ID = l.league_ID
            WHERE ml.is_active = TRUE
        """
        params = []
        
        if league_id:
            sql += " AND (t.league_ID = %s OR t.team_ID IS NULL)"
            params.append(league_id)
        
        sql += " ORDER BY ml.asking_price DESC"
        
        return execute_query(sql, params)
    
    @staticmethod
    def make_offer(coach_user_id: str, listing_id: str = None, player_id: str = None,
                   offered_price: float = None, offered_wage: float = 0,
                   contract_end_day: int = None, contract_end_month: int = None, contract_end_year: int = None):
        """
        Make an offer for a player.
        - If listing_id provided: offer on a listed player
        - If only player_id: direct offer to free agent
        """
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check transfer window
        can_transfer, error = CoachModel.can_do_transfers(coach['team_ID'])
        if not can_transfer:
            return None, error
        
        # Get player details
        if listing_id:
            listing = execute_query("""
                SELECT ml.*, p.player_ID, p.team_ID as player_team_id
                FROM market_listing ml
                JOIN player p ON ml.player_ID = p.player_ID
                WHERE ml.listing_ID = %s AND ml.is_active = TRUE
            """, [listing_id], fetch_one=True)
            
            if not listing:
                return None, "Listing not found or inactive"
            
            player_id = listing['player_ID']
            
            # Cannot buy own player
            if listing['player_team_id'] == coach['team_ID']:
                return None, "Cannot buy your own player"
        else:
            # Direct offer to free agent
            if not player_id:
                return None, "Player ID required for direct offer"
            
            player = execute_query("SELECT * FROM player WHERE player_ID = %s", [player_id], fetch_one=True)
            if not player:
                return None, "Player not found"
            
            if player['team_ID']:
                return None, "Player is not a free agent. Use listing to make offer."
            
            listing_id = None
        
        # Check budget
        if offered_price > coach['budget']:
            return None, "Insufficient budget"
        
        # Create offer
        offer_id = f"OFR{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO transfer_offer (offer_ID, listing_ID, player_ID, offering_team_ID,
                                           offered_price, offered_wage, 
                                           contract_end_day, contract_end_month, contract_end_year, status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'pending')
            """, [offer_id, listing_id, player_id, coach['team_ID'],
                  offered_price, offered_wage,
                  contract_end_day, contract_end_month, contract_end_year])
        
        return {'offer_ID': offer_id}, None
    
    @staticmethod
    def accept_offer_as_seller(coach_user_id: str, offer_id: str):
        """Accept an offer for a player you're selling (team sale)."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        offer = execute_query("""
            SELECT o.*, ml.listed_by_team_ID, p.player_ID
            FROM transfer_offer o
            JOIN market_listing ml ON o.listing_ID = ml.listing_ID
            JOIN player p ON o.player_ID = p.player_ID
            WHERE o.offer_ID = %s AND o.status = 'pending'
        """, [offer_id], fetch_one=True)
        
        if not offer:
            return None, "Offer not found or not pending"
        
        if offer['listed_by_team_ID'] != coach['team_ID']:
            return None, "You don't own this listing"
        
        # Process transfer
        return CoachModel._complete_transfer(offer)
    
    @staticmethod
    def _complete_transfer(offer):
        """Complete a transfer after acceptance."""
        sys_date = CoachModel.get_system_date()
        
        with connection.cursor() as cursor:
            # Deactivate old contract
            cursor.execute("""
                UPDATE player_contract SET is_active = FALSE
                WHERE player_ID = %s AND is_active = TRUE
            """, [offer['player_ID']])
            
            # Create new contract
            contract_id = f"CON{uuid.uuid4().hex[:8].upper()}"
            cursor.execute("""
                INSERT INTO player_contract (contract_ID, player_ID, team_ID,
                                            start_day, start_month, start_year,
                                            end_day, end_month, end_year, wage, is_active)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
            """, [contract_id, offer['player_ID'], offer['offering_team_ID'],
                  sys_date['day'], sys_date['month'], sys_date['year'],
                  offer['contract_end_day'], offer['contract_end_month'], offer['contract_end_year'],
                  offer['offered_wage']])
            
            # Update player team
            cursor.execute("""
                UPDATE player SET team_ID = %s WHERE player_ID = %s
            """, [offer['offering_team_ID'], offer['player_ID']])
            
            # Update team budgets
            cursor.execute("""
                UPDATE team SET budget = budget - %s WHERE team_ID = %s
            """, [offer['offered_price'], offer['offering_team_ID']])
            
            if offer.get('listed_by_team_ID'):
                cursor.execute("""
                    UPDATE team SET budget = budget + %s WHERE team_ID = %s
                """, [offer['offered_price'], offer['listed_by_team_ID']])
            
            # Deactivate listing
            if offer.get('listing_ID'):
                cursor.execute("""
                    UPDATE market_listing SET is_active = FALSE WHERE listing_ID = %s
                """, [offer['listing_ID']])
            
            # Update offer status
            cursor.execute("""
                UPDATE transfer_offer SET status = 'accepted' WHERE offer_ID = %s
            """, [offer['offer_ID']])
            
            # Reject other pending offers for same player
            cursor.execute("""
                UPDATE transfer_offer SET status = 'rejected'
                WHERE player_ID = %s AND status = 'pending' AND offer_ID != %s
            """, [offer['player_ID'], offer['offer_ID']])
        
        return {'success': True, 'contract_ID': contract_id}, None
    
    # =====================================================
    # LINEUP MANAGEMENT
    # =====================================================
    
    @staticmethod
    def get_available_players_for_lineup(coach_user_id: str, match_id: str):
        """
        Get players available for a match lineup.
        Excludes: suspended players, players listed for sale, 
                  injured players without medical approval
        """
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Get match
        match = execute_query("SELECT * FROM `match` WHERE match_ID = %s", [match_id], fetch_one=True)
        if not match:
            return None, "Match not found"
        
        # Check coach's team is in match
        if match['home_team_ID'] != coach['team_ID'] and match['away_team_ID'] != coach['team_ID']:
            return None, "Your team is not in this match"
        
        # Get suspended players for this specific match
        if match['home_team_ID'] == coach['team_ID']:
            suspended_list_str = match.get('home_suspended_players', '') or ''
        else:
            suspended_list_str = match.get('away_suspended_players', '') or ''
        
        suspended_player_ids = [x.strip() for x in suspended_list_str.split(',') if x.strip()]
        
        # Get all squad players
        players = execute_query("""
            SELECT p.*, u.user_name,
                   (SELECT COUNT(*) FROM market_listing ml 
                    WHERE ml.player_ID = p.player_ID AND ml.is_active = TRUE 
                    AND ml.listing_type = 'team_sale') as is_listed_for_sale,
                   (SELECT mar.status FROM medical_approval_request mar
                    WHERE mar.player_ID = p.player_ID AND mar.match_ID = %s
                    ORDER BY mar.created_at DESC LIMIT 1) as medical_approval_status
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.team_ID = %s
        """, [match_id, coach['team_ID']])
        
        available = []
        unavailable = []
        
        for player in players:
            reasons = []
            
            # Check if player is suspended for THIS specific match
            # Uses the match's suspended players list (set when red card was given)
            if player['player_ID'] in suspended_player_ids:
                reasons.append("Suspended (red card)")
            
            # Check if listed for sale
            if player['is_listed_for_sale'] > 0:
                reasons.append("Listed for sale")
            
            # Check injury
            if player['is_injured']:
                if player['medical_approval_status'] == 'approved':
                    pass  # Can play with approval
                elif player['medical_approval_status'] == 'pending':
                    reasons.append("Injured - medical approval pending")
                else:
                    reasons.append("Injured - needs medical approval")
            
            if reasons:
                unavailable.append({**player, 'unavailable_reasons': reasons})
            else:
                available.append(player)
        
        return {'available': available, 'unavailable': unavailable}, None
    
    @staticmethod
    def submit_lineup(coach_user_id: str, match_id: str, player_ids: list):
        """
        Submit a lineup for a match.
        Requires exactly 5 players.
        """
        if len(player_ids) != 5:
            return None, "Lineup must have exactly 5 players"
        
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Get match
        match = execute_query("SELECT * FROM `match` WHERE match_ID = %s", [match_id], fetch_one=True)
        if not match:
            return None, "Match not found"
        
        # Check team is in match
        is_home = match['home_team_ID'] == coach['team_ID']
        is_away = match['away_team_ID'] == coach['team_ID']
        
        if not is_home and not is_away:
            return None, "Your team is not in this match"
        
        # Check match is in future or today (can submit lineup on match day)
        sys_date = CoachModel.get_system_date()
        match_date = date(match['match_year'], match['match_month'], match['match_day'])
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if match_date < current_date:
            return None, "Cannot submit lineup for past matches"
        
        # Validate all players are available
        available_result, error = CoachModel.get_available_players_for_lineup(coach_user_id, match_id)
        if error:
            return None, error
        
        available_ids = [p['player_ID'] for p in available_result['available']]
        
        for pid in player_ids:
            if pid not in available_ids:
                return None, f"Player {pid} is not available for this match"
        
        # Extra validation: Double-check suspended players directly from database
        suspended_check = execute_query("""
            SELECT player_ID, user_ID
            FROM player
            WHERE player_ID IN %s AND is_suspended = TRUE
        """, [tuple(player_ids)])
        
        if suspended_check:
            suspended_ids = [p['player_ID'] for p in suspended_check]
            return None, f"Cannot submit lineup: Players {suspended_ids} are suspended (red card)"
        
        with connection.cursor() as cursor:
            # Remove existing lineup for this team in this match
            cursor.execute("""
                DELETE FROM match_lineup WHERE match_ID = %s AND team_ID = %s
            """, [match_id, coach['team_ID']])
            
            # Insert new lineup
            for idx, pid in enumerate(player_ids):
                lineup_id = f"LIN{uuid.uuid4().hex[:8].upper()}"
                cursor.execute("""
                    INSERT INTO match_lineup (lineup_ID, match_ID, team_ID, player_ID, is_starter, position_order)
                    VALUES (%s, %s, %s, %s, TRUE, %s)
                """, [lineup_id, match_id, coach['team_ID'], pid, idx + 1])
            
            # Update match lineup flag
            if is_home:
                cursor.execute("UPDATE `match` SET home_lineup_submitted = TRUE WHERE match_ID = %s", [match_id])
            else:
                cursor.execute("UPDATE `match` SET away_lineup_submitted = TRUE WHERE match_ID = %s", [match_id])
        
        return {'success': True, 'message': 'Lineup submitted'}, None
    
    @staticmethod
    def get_match_lineup(coach_user_id: str, match_id: str):
        """Get the lineup for a specific match if submitted by this coach."""
        # Verify coach access
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Get match details
        match = execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name,
                   at.name as away_team_name,
                   (m.home_team_ID = %s) as is_home
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.match_ID = %s
        """, [coach['team_ID'], match_id], fetch_one=True)
        
        if not match:
            return None, "Match not found"
        
        # Check if this coach's team is in this match
        if match['home_team_ID'] != coach['team_ID'] and match['away_team_ID'] != coach['team_ID']:
            return None, "Not authorized for this match"
        
        # Get lineup
        lineup = execute_query("""
            SELECT ml.*, u.user_name, p.position, p.is_injured, p.is_suspended
            FROM match_lineup ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE ml.match_ID = %s AND ml.team_ID = %s
            ORDER BY ml.position_order
        """, [match_id, coach['team_ID']])
        
        return {
            'match': match,
            'lineup': lineup,
            'is_submitted': (match['is_home'] and match['home_lineup_submitted']) or 
                           (not match['is_home'] and match['away_lineup_submitted'])
        }, None
    
    @staticmethod
    def request_medical_approval(coach_user_id: str, player_id: str, match_id: str):
        """Request medical approval for an injured player to play."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check player is in team and injured
        player = execute_query("""
            SELECT * FROM player WHERE player_ID = %s AND team_ID = %s
        """, [player_id, coach['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        if not player['is_injured']:
            return None, "Player is not injured"
        
        # Check match exists and team is involved
        match = execute_query("SELECT * FROM `match` WHERE match_ID = %s", [match_id], fetch_one=True)
        if not match:
            return None, "Match not found"
        
        if match['home_team_ID'] != coach['team_ID'] and match['away_team_ID'] != coach['team_ID']:
            return None, "Your team is not in this match"
        
        # Check no existing pending request
        existing = execute_query("""
            SELECT * FROM medical_approval_request
            WHERE player_ID = %s AND match_ID = %s AND status = 'pending'
        """, [player_id, match_id], fetch_one=True)
        
        if existing:
            return None, "Request already pending"
        
        request_id = f"MAR{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO medical_approval_request (request_ID, player_ID, match_ID, coach_ID, status)
                VALUES (%s, %s, %s, %s, 'pending')
            """, [request_id, player_id, match_id, coach['coach_ID']])
        
        return {'request_ID': request_id}, None
    
    # =====================================================
    # TRAINING
    # =====================================================
    
    @staticmethod
    def create_training(coach_user_id: str, training_day: int, training_month: int, training_year: int,
                        training_type: str = None, description: str = None, 
                        training_time: str = '10:00', duration_minutes: int = 90,
                        player_ids: list = None):
        """Create a training session and invite players."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check date is in future
        sys_date = CoachModel.get_system_date()
        training_date = date(training_year, training_month, training_day)
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if training_date <= current_date:
            return None, "Training must be scheduled for a future date"
        
        training_id = f"TRN{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO training (training_ID, team_ID, coach_ID, 
                                     training_day, training_month, training_year, training_time,
                                     training_type, description, duration_minutes, status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'scheduled')
            """, [training_id, coach['team_ID'], coach['coach_ID'],
                  training_day, training_month, training_year, training_time,
                  training_type, description, duration_minutes])
            
            # Invite players
            if player_ids:
                for pid in player_ids:
                    part_id = f"TRP{uuid.uuid4().hex[:8].upper()}"
                    cursor.execute("""
                        INSERT INTO training_participation (participation_ID, training_ID, player_ID, status)
                        VALUES (%s, %s, %s, 'invited')
                    """, [part_id, training_id, pid])
        
        return {'training_ID': training_id}, None
    
    @staticmethod
    def get_trainings(coach_user_id: str):
        """Get all training sessions for coach's team."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        trainings = execute_query("""
            SELECT t.*,
                   (SELECT COUNT(*) FROM training_participation tp 
                    WHERE tp.training_ID = t.training_ID) as total_invited,
                   (SELECT COUNT(*) FROM training_participation tp 
                    WHERE tp.training_ID = t.training_ID AND tp.status = 'accepted') as accepted_count,
                   (SELECT COUNT(*) FROM training_participation tp 
                    WHERE tp.training_ID = t.training_ID AND tp.status = 'declined') as declined_count,
                   (SELECT COUNT(*) FROM training_participation tp 
                    WHERE tp.training_ID = t.training_ID AND tp.status = 'no_response') as no_response_count
            FROM training t
            WHERE t.team_ID = %s
            ORDER BY t.training_year DESC, t.training_month DESC, t.training_day DESC
        """, [coach['team_ID']])
        
        return trainings, None
    
    @staticmethod
    def get_training(coach_user_id: str, training_id: str):
        """Get a single training session with participants."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        training = execute_query("""
            SELECT t.* FROM training t
            WHERE t.training_ID = %s AND t.team_ID = %s
        """, [training_id, coach['team_ID']], fetch_one=True)
        
        if not training:
            return None, "Training not found"
        
        participants = execute_query("""
            SELECT tp.*, p.player_ID, u.user_name, p.position
            FROM training_participation tp
            JOIN player p ON tp.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE tp.training_ID = %s
            ORDER BY u.user_name
        """, [training_id])
        
        return {'training': training, 'participants': participants}, None
    
    @staticmethod
    def update_training(coach_user_id: str, training_id: str, 
                        training_day: int = None, training_month: int = None, training_year: int = None,
                        training_time: str = None, training_type: str = None,
                        description: str = None, duration_minutes: int = None):
        """Update a training session."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check training exists and belongs to team
        training = execute_query("""
            SELECT * FROM training WHERE training_ID = %s AND team_ID = %s
        """, [training_id, coach['team_ID']], fetch_one=True)
        
        if not training:
            return None, "Training not found"
        
        if training['status'] != 'scheduled':
            return None, "Cannot update training that is not scheduled"
        
        # Build update query dynamically
        updates = []
        params = []
        
        if training_day is not None and training_month is not None and training_year is not None:
            # Validate date is in future
            sys_date = CoachModel.get_system_date()
            new_date = date(training_year, training_month, training_day)
            current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
            
            if new_date <= current_date:
                return None, "Training must be scheduled for a future date"
            
            updates.extend(['training_day = %s', 'training_month = %s', 'training_year = %s'])
            params.extend([training_day, training_month, training_year])
        
        if training_time is not None:
            updates.append('training_time = %s')
            params.append(training_time)
        
        if training_type is not None:
            updates.append('training_type = %s')
            params.append(training_type)
        
        if description is not None:
            updates.append('description = %s')
            params.append(description)
        
        if duration_minutes is not None:
            updates.append('duration_minutes = %s')
            params.append(duration_minutes)
        
        if not updates:
            return {'success': True, 'message': 'No changes made'}, None
        
        params.append(training_id)
        
        with connection.cursor() as cursor:
            cursor.execute(f"""
                UPDATE training SET {', '.join(updates)} WHERE training_ID = %s
            """, params)
        
        return {'success': True, 'message': 'Training updated'}, None
    
    @staticmethod
    def invite_players_to_training(coach_user_id: str, training_id: str, player_ids: list):
        """Invite additional players to a training session."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        training = execute_query("""
            SELECT * FROM training WHERE training_ID = %s AND team_ID = %s
        """, [training_id, coach['team_ID']], fetch_one=True)
        
        if not training:
            return None, "Training not found"
        
        if training['status'] != 'scheduled':
            return None, "Can only invite to scheduled trainings"
        
        # Get already invited players
        already_invited = execute_query("""
            SELECT player_ID FROM training_participation WHERE training_ID = %s
        """, [training_id])
        already_invited_ids = [p['player_ID'] for p in already_invited] if already_invited else []
        
        # Filter out already invited
        new_invites = [pid for pid in player_ids if pid not in already_invited_ids]
        
        if not new_invites:
            return {'success': True, 'message': 'All players already invited', 'invited': 0}, None
        
        with connection.cursor() as cursor:
            for pid in new_invites:
                # Verify player is in team
                player = execute_query("""
                    SELECT player_ID FROM player WHERE player_ID = %s AND team_ID = %s
                """, [pid, coach['team_ID']], fetch_one=True)
                
                if player:
                    part_id = f"TRP{uuid.uuid4().hex[:8].upper()}"
                    cursor.execute("""
                        INSERT INTO training_participation (participation_ID, training_ID, player_ID, status)
                        VALUES (%s, %s, %s, 'invited')
                    """, [part_id, training_id, pid])
        
        return {'success': True, 'message': f'Invited {len(new_invites)} players', 'invited': len(new_invites)}, None
    
    @staticmethod
    def remove_player_from_training(coach_user_id: str, training_id: str, player_id: str):
        """Remove a player invitation from a training session."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        training = execute_query("""
            SELECT * FROM training WHERE training_ID = %s AND team_ID = %s
        """, [training_id, coach['team_ID']], fetch_one=True)
        
        if not training:
            return None, "Training not found"
        
        if training['status'] != 'scheduled':
            return None, "Can only modify scheduled trainings"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                DELETE FROM training_participation 
                WHERE training_ID = %s AND player_ID = %s
            """, [training_id, player_id])
        
        return {'success': True, 'message': 'Player removed from training'}, None
    
    @staticmethod
    def get_training_stats(coach_user_id: str):
        """Get training attendance statistics for squad players."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        return execute_query("""
            SELECT p.player_ID, u.user_name,
                   COUNT(tp.participation_ID) as total_invited,
                   SUM(CASE WHEN tp.status = 'accepted' THEN 1 ELSE 0 END) as accepted,
                   SUM(CASE WHEN tp.status = 'declined' THEN 1 ELSE 0 END) as declined,
                   SUM(CASE WHEN tp.status = 'no_response' THEN 1 ELSE 0 END) as no_response,
                   SUM(CASE WHEN tp.attended = TRUE THEN 1 ELSE 0 END) as attended
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN training_participation tp ON p.player_ID = tp.player_ID
            WHERE p.team_ID = %s
            GROUP BY p.player_ID, u.user_name
            ORDER BY u.user_name
        """, [coach['team_ID']]), None
    
    # =====================================================
    # FIXTURES & STANDINGS
    # =====================================================
    
    @staticmethod
    def get_team_fixtures(coach_user_id: str):
        """Get upcoming and past fixtures for coach's team in current season."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Get current/latest active season for the team's league
        season = execute_query("""
            SELECT season_ID FROM season 
            WHERE league_ID = %s AND is_started = TRUE
            ORDER BY season_number DESC LIMIT 1
        """, [coach['league_ID']], fetch_one=True)
        
        if not season:
            return [], None  # No active season
        
        return execute_query("""
            SELECT m.*, 
                   ht.name as home_team_name, at.name as away_team_name,
                   ht.stadium_name, ht.stadium_city,
                   CASE WHEN m.home_team_ID = %s THEN 'home' ELSE 'away' END as team_side,
                   u.user_name as referee_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN referee r ON m.referee_ID = r.referee_ID
            LEFT JOIN user u ON r.user_ID = u.user_ID
            WHERE m.season_ID = %s 
              AND (m.home_team_ID = %s OR m.away_team_ID = %s)
            ORDER BY m.match_year, m.match_month, m.match_day
        """, [coach['team_ID'], season['season_ID'], coach['team_ID'], coach['team_ID']]), None
    
    @staticmethod
    def get_league_standings(coach_user_id: str):
        """Get league standings for coach's league."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        from .admin_model import AdminModel
        return AdminModel.get_standings(coach['league_ID']), None
    
    @staticmethod
    def get_coach_stats(coach_user_id: str):
        """
        Get coach statistics including win rate.
        Calculates: total matches, wins, draws, losses, win rate percentage.
        """
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Get all completed matches for coach's team
        matches = execute_query("""
            SELECT 
                match_ID,
                home_team_ID,
                away_team_ID,
                home_score,
                away_score
            FROM `match`
            WHERE (home_team_ID = %s OR away_team_ID = %s)
                AND status = 'completed'
        """, [coach['team_ID'], coach['team_ID']])
        
        total_matches = len(matches)
        wins = 0
        draws = 0
        losses = 0
        
        for match in matches:
            is_home = match['home_team_ID'] == coach['team_ID']
            team_score = match['home_score'] if is_home else match['away_score']
            opponent_score = match['away_score'] if is_home else match['home_score']
            
            if team_score > opponent_score:
                wins += 1
            elif team_score == opponent_score:
                draws += 1
            else:
                losses += 1
        
        win_rate = (wins / total_matches * 100) if total_matches > 0 else 0.0
        
        return {
            'total_matches': total_matches,
            'wins': wins,
            'draws': draws,
            'losses': losses,
            'win_rate': round(win_rate, 2)  # Percentage
        }, None
