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
        """Get all players in the team with suspension status."""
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

        # Add suspension info to each player directly from the player flag
        result = []
        for player in players:
            player_dict = dict(player)
            is_suspended = bool(player_dict.get('is_suspended'))
            player_dict['is_suspended'] = is_suspended
            player_dict['suspended_until_match'] = "Next match" if is_suspended else None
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
    def get_market_listings(league_id: str = None, position: str = None, 
                           min_age: int = None, max_age: int = None,
                           nationality: str = None, min_wage: float = None, 
                           max_wage: float = None, contract_expiry_year: int = None):
        """Get all active market listings with optional filters."""
        sql = """
            SELECT ml.*, p.position, p.age, p.nationality, p.market_value,
                   u.user_name as player_name,
                   t.name as current_team_name, t.league_ID,
                   l.name as league_name,
                   pc.wage as current_wage,
                   pc.end_day as contract_end_day,
                   pc.end_month as contract_end_month,
                   pc.end_year as contract_end_year
            FROM market_listing ml
            JOIN player p ON ml.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            LEFT JOIN league l ON t.league_ID = l.league_ID
            LEFT JOIN player_contract pc ON p.player_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE ml.is_active = TRUE
        """
        params = []
        
        if league_id:
            sql += " AND (t.league_ID = %s OR t.team_ID IS NULL)"
            params.append(league_id)
        
        if position:
            sql += " AND p.position = %s"
            params.append(position)
        
        if min_age is not None:
            sql += " AND p.age >= %s"
            params.append(min_age)
        
        if max_age is not None:
            sql += " AND p.age <= %s"
            params.append(max_age)
        
        if nationality:
            sql += " AND p.nationality LIKE %s"
            params.append(f"%{nationality}%")
        
        if min_wage is not None:
            sql += " AND (pc.wage >= %s OR pc.wage IS NULL)"
            params.append(min_wage)
        
        if max_wage is not None:
            sql += " AND (pc.wage <= %s OR pc.wage IS NULL)"
            params.append(max_wage)
        
        if contract_expiry_year is not None:
            sql += " AND (pc.end_year = %s OR pc.end_year IS NULL)"
            params.append(contract_expiry_year)
        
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
        
        # Check team size limit (maximum 10 players)
        current_player_count = execute_query("""
            SELECT COUNT(*) as player_count FROM player WHERE team_ID = %s
        """, [coach['team_ID']], fetch_one=True)
        
        if current_player_count and current_player_count['player_count'] >= 10:
            return None, "Team player limit reached (maximum 10 players). Release a player before making new offers."
        
        # Create offer
        offer_id = f"OFR{uuid.uuid4().hex[:8].upper()}"
        
        with connection.cursor() as cursor:
            # Remove existing pending offers from this team for the same player to avoid duplicates/spam
            cursor.execute("""
                DELETE FROM transfer_offer
                WHERE offering_team_ID = %s AND player_ID = %s AND status = 'pending'
            """, [coach['team_ID'], player_id])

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
            SELECT o.*, ml.listed_by_team_ID, p.player_ID, t.league_ID as buyer_league_ID
            FROM transfer_offer o
            JOIN market_listing ml ON o.listing_ID = ml.listing_ID
            JOIN player p ON o.player_ID = p.player_ID
            JOIN team t ON o.offering_team_ID = t.team_ID
            WHERE o.offer_ID = %s AND o.status = 'pending'
        """, [offer_id], fetch_one=True)
        
        if not offer:
            return None, "Offer not found or not pending"
        
        if offer['listed_by_team_ID'] != coach['team_ID']:
            return None, "You don't own this listing"
        
        # Check if buyer's league is in off-season
        if not CoachModel.is_off_season(offer['buyer_league_ID']):
            return None, "Cannot complete transfer: The buying team's league season is in progress. Transfers are only allowed during off-season."
        
        # Process transfer
        return CoachModel._complete_transfer(offer)
    
    @staticmethod
    def is_off_season(league_id: str):
        """Check if a league is in off-season (no active season in progress)."""
        season = execute_query("""
            SELECT * FROM season 
            WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE
        """, [league_id], fetch_one=True)
        return season is None
    
    @staticmethod
    def reject_offer_as_seller(coach_user_id: str, offer_id: str):
        """Reject an offer for a player you're selling (team sale) - do NOT complete the transfer."""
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
        
        # Get player info for activity logging
        player_info = execute_query("""
            SELECT p.*, u.user_name as player_name
            FROM player p JOIN user u ON p.user_ID = u.user_ID
            WHERE p.player_ID = %s
        """, [offer['player_ID']], fetch_one=True)
        
        # Get buyer team/coach info for activity logging
        buyer_team = execute_query("""
            SELECT t.*, c.user_ID as coach_user_id, u.user_name as coach_name
            FROM team t
            JOIN coach c ON t.team_ID = c.team_ID
            JOIN user u ON c.user_ID = u.user_ID
            WHERE t.team_ID = %s
        """, [offer['offering_team_ID']], fetch_one=True)
        
        # Update offer status to rejected
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE transfer_offer SET status = 'rejected' WHERE offer_ID = %s
            """, [offer_id])
        
        # Log activity for the buyer whose offer was rejected
        if buyer_team:
            CoachModel.log_transfer_activity(
                coach_user_id=buyer_team['coach_user_id'],
                team_id=buyer_team['team_ID'],
                activity_type='offer_rejected',
                player_id=offer['player_ID'],
                player_name=player_info['player_name'] if player_info else 'Unknown',
                message=f"[REJECTED] Your offer for {player_info['player_name'] if player_info else 'Player'} (${offer['offered_price']:,.0f}) was declined by the seller.",
                other_team_id=coach['team_ID'],
                other_team_name=coach['team_name'],
                other_coach_name=None,  # Could add if needed
                transfer_price=offer['offered_price']
            )
        
        return {'success': True, 'message': 'Offer rejected'}, None
    
    @staticmethod
    def get_transfer_window_status(coach_user_id: str):
        """Get transfer window status for coach's team."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check if season is in progress
        season = execute_query("""
            SELECT s.*, l.name as league_name FROM season s
            JOIN league l ON s.league_ID = l.league_ID
            WHERE s.league_ID = %s AND s.is_started = TRUE AND s.is_finished = FALSE
            ORDER BY s.season_number DESC LIMIT 1
        """, [coach['league_ID']], fetch_one=True)
        
        if season:
            return {
                'is_open': False,
                'message': 'Transfer window closed. Match season in progress.',
                'season_name': f"Season {season.get('season_number', '')}",
                'league_name': season.get('league_name', ''),
                'can_buy_free_agents': True,  # Can still buy free agents
                'can_sell_team_players': False
            }, None
        else:
            return {
                'is_open': True,
                'message': 'Transfer window open. Off-season.',
                'can_buy_free_agents': True,
                'can_sell_team_players': True
            }, None
    
    @staticmethod
    def cancel_my_offer(coach_user_id: str, offer_id: str):
        """Cancel an offer that this coach's team has made (as buyer)."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        offer = execute_query("""
            SELECT * FROM transfer_offer 
            WHERE offer_ID = %s AND offering_team_ID = %s AND status = 'pending'
        """, [offer_id, coach['team_ID']], fetch_one=True)
        
        if not offer:
            return None, "Offer not found or you are not the offering team"
        
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE transfer_offer SET status = 'cancelled' WHERE offer_ID = %s
            """, [offer_id])
        
        return {'success': True, 'message': 'Offer cancelled'}, None
    
    @staticmethod
    def get_my_outgoing_offers(coach_user_id: str):
        """Get all pending offers that this coach's team has made (as buyer)."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        offers = execute_query("""
            SELECT o.*, p.position, u.user_name as player_name,
                   t.name as player_current_team, l.name as player_league
            FROM transfer_offer o
            JOIN player p ON o.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON p.team_ID = t.team_ID
            LEFT JOIN league l ON t.league_ID = l.league_ID
            WHERE o.offering_team_ID = %s AND o.status = 'pending'
            ORDER BY o.created_at DESC
        """, [coach['team_ID']])
        
        return offers or [], None
    
    @staticmethod
    def get_incoming_offers(coach_user_id: str):
        """Get all pending offers on players this coach has listed for sale."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        offers = execute_query("""
            SELECT o.*, p.position, u.user_name as player_name,
                   buyer_team.name as offering_team_name, buyer_team.budget as buyer_budget,
                   buyer_coach_user.user_name as buyer_coach_name,
                   buyer_league.name as buyer_league_name
            FROM transfer_offer o
            JOIN market_listing ml ON o.listing_ID = ml.listing_ID
            JOIN player p ON o.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN team buyer_team ON o.offering_team_ID = buyer_team.team_ID
            JOIN league buyer_league ON buyer_team.league_ID = buyer_league.league_ID
            JOIN coach buyer_coach ON buyer_coach.team_ID = buyer_team.team_ID
            JOIN user buyer_coach_user ON buyer_coach.user_ID = buyer_coach_user.user_ID
            WHERE ml.listed_by_team_ID = %s AND ml.is_active = TRUE AND o.status = 'pending'
            ORDER BY o.offered_price DESC
        """, [coach['team_ID']])
        
        return offers or [], None
    
    @staticmethod
    def _complete_transfer(offer):
        """Complete a transfer after acceptance."""
        sys_date = CoachModel.get_system_date()
        
        
        # Get current buyer team budget (fresh from DB)
        buyer_team_check = execute_query("""
            SELECT budget FROM team WHERE team_ID = %s
        """, [offer['offering_team_ID']], fetch_one=True)
        
        if not buyer_team_check:
            return None, "Buying team not found"
        
        # Re-check budget at completion time
        if offer['offered_price'] > buyer_team_check['budget']:
            return None, f"Transfer failed: Insufficient budget. The buying team's current budget (${buyer_team_check['budget']:,.0f}) is less than the offered price (${offer['offered_price']:,.0f}). This may have occurred due to other transfers being completed."
        
        # Re-check team size limit (maximum 10 players)
        current_player_count = execute_query("""
            SELECT COUNT(*) as player_count FROM player WHERE team_ID = %s
        """, [offer['offering_team_ID']], fetch_one=True)
        
        if current_player_count and current_player_count['player_count'] >= 10:
            return None, "Transfer failed: Team roster limit reached (maximum 10 players). Release a player before completing this transfer."
        
        
        # Get player info for logging
        player_info = execute_query("""
            SELECT p.*, u.user_name as player_name
            FROM player p JOIN user u ON p.user_ID = u.user_ID
            WHERE p.player_ID = %s
        """, [offer['player_ID']], fetch_one=True)
        
        # Get buyer team/coach info
        buyer_team = execute_query("""
            SELECT t.*, c.user_ID as coach_user_id, u.user_name as coach_name
            FROM team t
            JOIN coach c ON t.team_ID = c.team_ID
            JOIN user u ON c.user_ID = u.user_ID
            WHERE t.team_ID = %s
        """, [offer['offering_team_ID']], fetch_one=True)
        
        # Get seller team/coach info if exists
        seller_team = None
        if offer.get('listed_by_team_ID'):
            seller_team = execute_query("""
                SELECT t.*, c.user_ID as coach_user_id, u.user_name as coach_name
                FROM team t
                JOIN coach c ON t.team_ID = c.team_ID
                JOIN user u ON c.user_ID = u.user_ID
                WHERE t.team_ID = %s
            """, [offer['listed_by_team_ID']], fetch_one=True)
        
        # Get other pending offers before we reject them
        other_offers = execute_query("""
            SELECT o.*, t.name as team_name, c.user_ID as coach_user_id
            FROM transfer_offer o
            JOIN team t ON o.offering_team_ID = t.team_ID
            JOIN coach c ON t.team_ID = c.team_ID
            WHERE o.player_ID = %s AND o.status = 'pending' AND o.offer_ID != %s
        """, [offer['player_ID'], offer['offer_ID']])
        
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
        
        # Log activity for BUYER: offer_accepted
        if buyer_team:
            CoachModel.log_transfer_activity(
                coach_user_id=buyer_team['coach_user_id'],
                team_id=buyer_team['team_ID'],
                activity_type='offer_accepted',
                player_id=offer['player_ID'],
                player_name=player_info['player_name'] if player_info else 'Unknown',
                message=f"[BOUGHT] Congratulations! {player_info['player_name'] if player_info else 'Player'} joined your team for ${offer['offered_price']:,.0f}. Contract until {offer['contract_end_day']}/{offer['contract_end_month']}/{offer['contract_end_year']}, annual wage ${offer['offered_wage']:,.0f}.",
                other_team_id=offer.get('listed_by_team_ID'),
                other_team_name=seller_team['name'] if seller_team else 'Free Agent',
                other_coach_name=seller_team['coach_name'] if seller_team else None,
                transfer_price=offer['offered_price'],
                wage=offer['offered_wage'],
                contract_end_day=offer['contract_end_day'],
                contract_end_month=offer['contract_end_month'],
                contract_end_year=offer['contract_end_year']
            )
        
        # Log activity for SELLER: player_sold
        if seller_team:
            CoachModel.log_transfer_activity(
                coach_user_id=seller_team['coach_user_id'],
                team_id=seller_team['team_ID'],
                activity_type='player_sold',
                player_id=offer['player_ID'],
                player_name=player_info['player_name'] if player_info else 'Unknown',
                message=f"[SOLD] {player_info['player_name'] if player_info else 'Player'} transferred to {buyer_team['name']} for ${offer['offered_price']:,.0f}. Coach {buyer_team['coach_name']} added the player to their squad.",
                other_team_id=buyer_team['team_ID'],
                other_team_name=buyer_team['name'],
                other_coach_name=buyer_team['coach_name'],
                transfer_price=offer['offered_price'],
                wage=offer['offered_wage'],
                contract_end_day=offer['contract_end_day'],
                contract_end_month=offer['contract_end_month'],
                contract_end_year=offer['contract_end_year']
            )
        
        # Log activity for REJECTED bidders
        for other_offer in other_offers:
            CoachModel.log_transfer_activity(
                coach_user_id=other_offer['coach_user_id'],
                team_id=other_offer['offering_team_ID'],
                activity_type='offer_rejected',
                player_id=offer['player_ID'],
                player_name=player_info['player_name'] if player_info else 'Unknown',
                message=f"[REJECTED] Your offer for {player_info['player_name'] if player_info else 'Player'} was not accepted. Player transferred to {buyer_team['name']} for ${offer['offered_price']:,.0f}.",
                other_team_id=buyer_team['team_ID'],
                other_team_name=buyer_team['name'],
                other_coach_name=buyer_team['coach_name'],
                transfer_price=offer['offered_price']
            )
        
        return {'success': True, 'contract_ID': contract_id}, None
    
    # =====================================================
    # LINEUP MANAGEMENT
    # =====================================================
    
    @staticmethod
    def get_available_players_for_lineup(coach_user_id: str, match_id: str):
        """
        Get players available for a match lineup.
        Excludes: suspended players, players listed for sale, 
                  injured players without medical clearance (unless recovered by match date)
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
        
        # Match date for comparisons
        match_date = date(match['match_year'], match['match_month'], match['match_day'])
        
        # Get all squad players with clearance request status
        players = execute_query("""
            SELECT p.*, u.user_name,
                   (SELECT COUNT(*) FROM market_listing ml 
                    WHERE ml.player_ID = p.player_ID AND ml.is_active = TRUE 
                    AND ml.listing_type = 'team_sale') as is_listed_for_sale,
                   (SELECT cr.status FROM clearance_request cr
                    WHERE cr.player_ID = p.player_ID AND cr.match_ID = %s
                    ORDER BY cr.created_at DESC LIMIT 1) as clearance_status,
                   pc.end_day as contract_end_day,
                   pc.end_month as contract_end_month,
                   pc.end_year as contract_end_year
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN player_contract pc ON p.player_ID = pc.player_ID AND pc.is_active = TRUE
            WHERE p.team_ID = %s
        """, [match_id, coach['team_ID']])
        
        available = []
        unavailable = []
        
        for player in players:
            reasons = []
            
            # Check if player is suspended for THIS match (from red_card_suspension table)
            suspended = execute_query("""
                SELECT rcs.*, 
                       red_match.match_day as red_card_day,
                       red_match.match_month as red_card_month,
                       red_match.match_year as red_card_year
                FROM red_card_suspension rcs
                JOIN `match` red_match ON rcs.red_card_match_ID = red_match.match_ID
                WHERE rcs.player_ID = %s 
                  AND rcs.suspended_for_match_ID = %s
                  AND rcs.status = 'active'
            """, [player['player_ID'], match_id], fetch_one=True)
            
            if suspended:
                red_card_date = f"{suspended['red_card_day']}/{suspended['red_card_month']}/{suspended['red_card_year']}"
                reasons.append(f"Suspended (red card from match on {red_card_date})")
            
            # Check if listed for sale
            if player['is_listed_for_sale'] > 0:
                reasons.append("Listed for sale")
            
            # Check injury - but consider recovery date
            if player['is_injured']:
                # Check if player will be recovered by match date
                recovery_day = player.get('injury_recovery_day')
                recovery_month = player.get('injury_recovery_month')
                recovery_year = player.get('injury_recovery_year')
                
                will_be_recovered = False
                if recovery_day and recovery_month and recovery_year:
                    try:
                        recovery_date = date(recovery_year, recovery_month, recovery_day)
                        # Player is available if match is on or after recovery date
                        if match_date >= recovery_date:
                            will_be_recovered = True
                    except (ValueError, TypeError):
                        pass
                
                if will_be_recovered:
                    # Player will be recovered by match day - available!
                    pass
                elif player['clearance_status'] == 'approved':
                    # Has approved clearance - can play
                    pass
                elif player['clearance_status'] == 'pending':
                    reasons.append("Injured - clearance request pending")
                elif player['clearance_status'] == 'denied' or player['clearance_status'] == 'auto_denied':
                    reasons.append("Injured - clearance denied")
                else:
                    # No clearance request
                    recovery_str = ""
                    if recovery_day and recovery_month and recovery_year:
                        recovery_str = f" (recovers {recovery_day}/{recovery_month}/{recovery_year})"
                    reasons.append(f"Injured{recovery_str} - needs clearance request")
            
            # Check contract expiry - player cannot play if contract ends before match day
            if player.get('contract_end_year') and player.get('contract_end_month') and player.get('contract_end_day'):
                try:
                    contract_end = date(player['contract_end_year'], player['contract_end_month'], player['contract_end_day'])
                    if contract_end < match_date:
                        reasons.append("Contract expires before match day")
                except (ValueError, TypeError):
                    pass  # Invalid date, ignore
            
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

        # Find the first non-completed match in chronological order
        first_non_completed_match = execute_query("""
            SELECT match_ID
            FROM `match`
            WHERE season_ID = %s
              AND (home_team_ID = %s OR away_team_ID = %s)
              AND status != 'completed'
            ORDER BY match_year ASC, match_month ASC, match_day ASC
            LIMIT 1
        """, [match['season_ID'], coach['team_ID'], coach['team_ID']], fetch_one=True)

        if not first_non_completed_match:
            return None, "All matches in this season are completed"
        
        # Coach can only submit lineup for the first non-completed match
        if match_id != first_non_completed_match['match_ID']:
            return None, "You must complete your current match before submitting lineup for future matches."
        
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
            SELECT rcs.player_ID
            FROM red_card_suspension rcs
            WHERE rcs.suspended_for_match_ID = %s 
              AND rcs.status = 'active'
              AND rcs.player_ID IN %s
        """, [match_id, tuple(player_ids)])
        
        if suspended_check:
            suspended_ids = [p['player_ID'] for p in suspended_check]
            return None, f"Cannot submit lineup: Players {suspended_ids} are suspended (red card ban) for this match"
        
        # Extra validation: Double-check injured players
        # They can only play if: 1) match date >= recovery date, or 2) they have approved clearance
        injured_check = execute_query("""
            SELECT p.player_ID, u.user_name,
                   p.injury_recovery_day, p.injury_recovery_month, p.injury_recovery_year,
                   (SELECT cr.status FROM clearance_request cr 
                    WHERE cr.player_ID = p.player_ID AND cr.match_ID = %s 
                    ORDER BY cr.created_at DESC LIMIT 1) as clearance_status
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.player_ID IN %s AND p.is_injured = TRUE
        """, [match_id, tuple(player_ids)])
        
        ineligible_injured = []
        for player in (injured_check or []):
            # Check if match date >= recovery date
            recovery_day = player.get('injury_recovery_day')
            recovery_month = player.get('injury_recovery_month')
            recovery_year = player.get('injury_recovery_year')
            
            will_be_recovered = False
            if recovery_day and recovery_month and recovery_year:
                try:
                    recovery_date = date(recovery_year, recovery_month, recovery_day)
                    if match_date >= recovery_date:
                        will_be_recovered = True
                except (ValueError, TypeError):
                    pass
            
            # Check clearance status
            has_clearance = player.get('clearance_status') == 'approved'
            
            if not will_be_recovered and not has_clearance:
                ineligible_injured.append(player['user_name'])
        
        if ineligible_injured:
            return None, f"Cannot submit lineup: Injured players {ineligible_injured} are not cleared for this match"
        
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
    
    # =====================================================
    # TRANSFER ACTIVITY LOGGING
    # =====================================================
    
    @staticmethod
    def log_transfer_activity(
        coach_user_id: str,
        team_id: str,
        activity_type: str,
        player_id: str,
        player_name: str,
        message: str,
        other_team_id: str = None,
        other_team_name: str = None,
        other_coach_name: str = None,
        transfer_price: float = None,
        wage: float = None,
        contract_end_day: int = None,
        contract_end_month: int = None,
        contract_end_year: int = None
    ):
        """Log a transfer activity for a coach."""
        from .base_model import BaseModel
        
        activity_id = f"TA{uuid.uuid4().hex[:18].upper()}"
        sys_date = BaseModel.get_system_date()
        
        execute_query("""
            INSERT INTO transfer_activity 
            (activity_ID, coach_user_ID, team_ID, activity_type, player_ID, player_name,
             other_team_ID, other_team_name, other_coach_name,
             transfer_price, wage, contract_end_day, contract_end_month, contract_end_year,
             message, activity_day, activity_month, activity_year)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, [
            activity_id, coach_user_id, team_id, activity_type, player_id, player_name,
            other_team_id, other_team_name, other_coach_name,
            transfer_price, wage, contract_end_day, contract_end_month, contract_end_year,
            message, sys_date['day'], sys_date['month'], sys_date['year']
        ])
        
        return activity_id
    
    @staticmethod
    def get_my_activities(coach_user_id: str, category: str = None):
        """
        Get transfer activities for a coach.
        category: 'bought', 'sold', or None for all
        """
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        sql = """
            SELECT * FROM transfer_activity
            WHERE coach_user_ID = %s
        """
        params = [coach_user_id]
        
        if category == 'bought':
            sql += " AND activity_type IN ('offer_accepted', 'offer_rejected', 'offer_cancelled', 'listing_cancelled')"
        elif category == 'sold':
            sql += " AND activity_type = 'player_sold'"
        
        sql += " ORDER BY created_at DESC LIMIT 50"
        
        activities = execute_query(sql, params)
        
        return {
            'activities': activities,
            'unread_count': sum(1 for a in activities if not a['is_read'])
        }, None
    
    @staticmethod
    def mark_activities_read(coach_user_id: str):
        """Mark all activities as read for a coach."""
        execute_query("""
            UPDATE transfer_activity SET is_read = TRUE
            WHERE coach_user_ID = %s AND is_read = FALSE
        """, [coach_user_id])
        return True
    # =====================================================
    # CLEARANCE REQUESTS (for injured players)
    # =====================================================
    
    @staticmethod
    def _generate_clearance_request_id():
        """Generate next clearance request ID."""
        with connection.cursor() as cursor:
            cursor.execute("SELECT next_val FROM id_sequences WHERE name = 'clearance_request_ID' FOR UPDATE")
            row = cursor.fetchone()
            if row:
                next_val = row[0]
                cursor.execute("UPDATE id_sequences SET next_val = next_val + 1 WHERE name = 'clearance_request_ID'")
            else:
                next_val = 1
                cursor.execute("INSERT INTO id_sequences (name, next_val) VALUES ('clearance_request_ID', 2)")
            return f"CLR{str(next_val).zfill(5)}"
    
    @staticmethod
    def get_injured_players_for_clearance(coach_user_id: str):
        """Get injured players that coach can request clearance for.
        Excludes players who already have any clearance request (pending/approved).
        """
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Get injured players with their injury details
        # Exclude players who already have any pending or approved clearance request
        players = execute_query("""
            SELECT p.player_ID, u.user_name as name, p.position,
                   p.is_injured, p.injury_description,
                   p.injury_recovery_day, p.injury_recovery_month, p.injury_recovery_year,
                   i.injury_ID, i.injury_type, i.severity, i.recovery_days,
                   i.injury_day, i.injury_month, i.injury_year
            FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN injury i ON p.player_ID = i.player_ID AND i.status = 'active'
            WHERE p.team_ID = %s AND p.is_injured = TRUE
              AND NOT EXISTS (
                  SELECT 1 FROM clearance_request cr 
                  WHERE cr.player_ID = p.player_ID 
                    AND cr.status IN ('pending', 'approved')
              )
            ORDER BY p.injury_recovery_year, p.injury_recovery_month, p.injury_recovery_day
        """, [coach['team_ID']])
        
        return players, None
    
    @staticmethod
    def get_upcoming_matches_for_clearance(coach_user_id: str):
        """Get upcoming matches for the team (for clearance request)."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        sys_date = CoachModel.get_system_date()
        
        matches = execute_query("""
            SELECT m.match_ID, m.match_day, m.match_month, m.match_year,
                   ht.name as home_team_name, at.name as away_team_name,
                   m.home_team_ID, m.away_team_ID
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE (m.home_team_ID = %s OR m.away_team_ID = %s)
              AND m.status IN ('scheduled', 'lineup_pending')
              AND (m.match_year > %s 
                   OR (m.match_year = %s AND m.match_month > %s)
                   OR (m.match_year = %s AND m.match_month = %s AND m.match_day >= %s))
            ORDER BY m.match_year, m.match_month, m.match_day
            LIMIT 10
        """, [coach['team_ID'], coach['team_ID'], 
              sys_date['year'], sys_date['year'], sys_date['month'],
              sys_date['year'], sys_date['month'], sys_date['day']])
        
        return matches, None
    
    @staticmethod
    def request_clearance(coach_user_id: str, player_id: str, match_id: str, reason: str = None):
        """Request clearance for an injured player to play in a specific match."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        # Check player is in team and injured
        player = execute_query("""
            SELECT p.*, u.user_name FROM player p
            JOIN user u ON p.user_ID = u.user_ID
            WHERE p.player_ID = %s AND p.team_ID = %s
        """, [player_id, coach['team_ID']], fetch_one=True)
        
        if not player:
            return None, "Player not found in your team"
        
        if not player['is_injured']:
            return None, "Player is not injured, no clearance needed"
        
        # Check match exists and team is playing
        match = execute_query("""
            SELECT * FROM `match` WHERE match_ID = %s
        """, [match_id], fetch_one=True)
        
        if not match:
            return None, "Match not found"
        
        if match['home_team_ID'] != coach['team_ID'] and match['away_team_ID'] != coach['team_ID']:
            return None, "Your team is not playing in this match"
        
        # Check match is in the future
        sys_date = CoachModel.get_system_date()
        match_date = date(match['match_year'], match['match_month'], match['match_day'])
        current_date = date(sys_date['year'], sys_date['month'], sys_date['day'])
        
        if match_date < current_date:
            return None, "Cannot request clearance for past matches"
        
        # Check if request already exists for this player/match
        existing = execute_query("""
            SELECT * FROM clearance_request 
            WHERE player_ID = %s AND match_ID = %s
        """, [player_id, match_id], fetch_one=True)
        
        if existing:
            return None, f"Clearance request already exists for this player/match (status: {existing['status']})"
        
        # Get active injury for reference
        injury = execute_query("""
            SELECT injury_ID FROM injury 
            WHERE player_ID = %s AND status = 'active'
            ORDER BY created_at DESC LIMIT 1
        """, [player_id], fetch_one=True)
        
        # Create clearance request
        request_id = CoachModel._generate_clearance_request_id()
        
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO clearance_request (
                    request_ID, coach_ID, team_ID, player_ID, match_ID,
                    injury_ID, reason, request_day, request_month, request_year, status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'pending')
            """, [
                request_id, coach['coach_ID'], coach['team_ID'], player_id, match_id,
                injury['injury_ID'] if injury else None, reason,
                sys_date['day'], sys_date['month'], sys_date['year']
            ])
        
        return {
            'success': True,
            'request_ID': request_id,
            'message': f"Clearance request submitted for {player['user_name']}"
        }, None
    
    @staticmethod
    def get_my_clearance_requests(coach_user_id: str):
        """Get all clearance requests made by this coach."""
        coach = CoachModel.get_coach_by_user_id(coach_user_id)
        if not coach:
            return None, "Coach not found"
        
        requests = execute_query("""
            SELECT cr.*, u.user_name as player_name, p.position as player_position,
                   m.match_day, m.match_month, m.match_year,
                   ht.name as home_team_name, at.name as away_team_name,
                   i.injury_type, i.severity
            FROM clearance_request cr
            JOIN player p ON cr.player_ID = p.player_ID
            JOIN user u ON p.user_ID = u.user_ID
            JOIN `match` m ON cr.match_ID = m.match_ID
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN injury i ON cr.injury_ID = i.injury_ID
            WHERE cr.team_ID = %s
            ORDER BY cr.created_at DESC
        """, [coach['team_ID']])
        
        return requests, None