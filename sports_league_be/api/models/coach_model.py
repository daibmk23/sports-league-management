import uuid
from typing import List, Optional
from api.utils.db_utils import execute_query
from django.db import connection


class CoachModel:
    """Model for Coach operations."""

    @staticmethod
    def get_coach_team(coach_id: str):
        """Get the team ID for a coach."""
        sql = "SELECT team_ID FROM coach WHERE user_ID = %s"
        result = execute_query(sql, [coach_id])
        return result[0]['team_ID'] if result else None

    @staticmethod
    def get_team_info(coach_id: str):
        """Get team info including league."""
        sql = """
                 SELECT t.team_ID, t.name as team_name, t.budget, t.league_ID,
                     l.name as league_name, l.season, l.current_week,
                     l.current_day, l.current_month, l.current_year,
                     (SELECT s.is_transfer_window_open FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as is_transfer_window_open,
                     (SELECT s.is_started FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1) as is_started
            FROM coach c
            JOIN team t ON c.team_ID = t.team_ID
            JOIN league l ON t.league_ID = l.league_ID
            WHERE c.user_ID = %s
        """
        result = execute_query(sql, [coach_id])
        return result[0] if result else None

    # ============================================
    # SQUAD MANAGEMENT
    # ============================================

    @staticmethod
    def get_squad(coach_id: str):
        """Get squad for coach's team with player status."""
        team_id = CoachModel.get_coach_team(coach_id)
        if not team_id:
            return []

        sql = """
            SELECT 
                p.user_ID as player_id,
                u.user_name,
                p.position,
                p.overall_rating,
                p.age,
                p.nationality,
                pc.jersey_number,
                pc.wage,
                pc.contract_end_date,
                CASE 
                    WHEN pi.injury_ID IS NOT NULL AND pi.is_recovered = FALSE THEN 'injured'
                    WHEN pcs.suspension_matches_remaining > 0 THEN 'suspended'
                    ELSE 'available'
                END as status,
                pi.severity as injury_severity,
                pi.expected_recovery_date,
                pcs.yellow_cards,
                pcs.red_cards,
                pcs.suspension_matches_remaining
            FROM player_contract pc
            JOIN player p ON pc.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN player_injury pi ON p.user_ID = pi.player_ID AND pi.is_recovered = FALSE
            LEFT JOIN player_card_status pcs ON p.user_ID = pcs.player_ID 
                AND pcs.suspension_matches_remaining > 0
            WHERE pc.team_ID = %s AND pc.is_active = TRUE
            ORDER BY pc.jersey_number
        """
        return execute_query(sql, [team_id])

    # ============================================
    # MARKET & TRANSFERS
    # ============================================

    @staticmethod
    def get_market_listings(coach_id: str):
        """Get all active market listings."""
        team_id = CoachModel.get_coach_team(coach_id)

        sql = """
            SELECT 
                ml.listing_ID,
                ml.player_ID,
                u.user_name as player_name,
                p.position,
                p.age,
                p.nationality,
                p.overall_rating,
                ml.asking_price,
                ml.seller_team_ID,
                t.name as seller_team_name,
                ml.listed_date
            FROM market_listing ml
            JOIN player p ON ml.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            LEFT JOIN team t ON ml.seller_team_ID = t.team_ID
            WHERE ml.is_active = TRUE AND (ml.seller_team_ID IS NULL OR ml.seller_team_ID != %s)
            ORDER BY ml.listed_date DESC
        """
        return execute_query(sql, [team_id])

    @staticmethod
    def create_transfer_offer(coach_id: str, listing_id: str, offered_price: float, 
                               offered_wage: float, contract_end_date: str):
        """Create a transfer offer."""
        team_info = CoachModel.get_team_info(coach_id)
        if not team_info:
            raise ValueError("Coach has no team")

        if not team_info['is_transfer_window_open']:
            raise ValueError("Transfer window is closed")

        if offered_price > team_info['budget']:
            raise ValueError("Insufficient budget")

        # Check listing exists and is active
        listing = execute_query(
            "SELECT * FROM market_listing WHERE listing_ID = %s AND is_active = TRUE",
            [listing_id]
        )
        if not listing:
            raise ValueError("Listing not found or inactive")

        offer_id = uuid.uuid4().hex[:8]
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO transfer_offer 
                (offer_ID, listing_ID, buyer_coach_ID, offered_price, offered_wage, 
                 offered_contract_end_date, status)
                VALUES (%s, %s, %s, %s, %s, %s, 'pending')
            """, [offer_id, listing_id, coach_id, offered_price, offered_wage, contract_end_date])

        return offer_id

    @staticmethod
    def get_my_offers(coach_id: str):
        """Get offers made by this coach."""
        sql = """
            SELECT 
                o.offer_ID, o.listing_ID, o.offered_price, o.offered_wage,
                o.offered_contract_end_date, o.status, o.offer_date,
                p.user_ID as player_id, u.user_name as player_name,
                p.position, p.overall_rating
            FROM transfer_offer o
            JOIN market_listing ml ON o.listing_ID = ml.listing_ID
            JOIN player p ON ml.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE o.buyer_coach_ID = %s
            ORDER BY o.offer_date DESC
        """
        return execute_query(sql, [coach_id])

    @staticmethod
    def accept_offer(offer_id: str):
        """Accept a transfer offer and complete the transfer."""
        # Get offer details
        offer = execute_query("""
            SELECT o.*, ml.player_ID, ml.seller_team_ID
            FROM transfer_offer o
            JOIN market_listing ml ON o.listing_ID = ml.listing_ID
            WHERE o.offer_ID = %s AND o.status = 'pending'
        """, [offer_id])

        if not offer:
            raise ValueError("Offer not found or not pending")

        offer = offer[0]

        # Get buyer team info
        buyer_team = execute_query(
            "SELECT team_ID FROM coach WHERE user_ID = %s",
            [offer['buyer_coach_ID']]
        )
        if not buyer_team:
            raise ValueError("Buyer coach has no team")

        buyer_team_id = buyer_team[0]['team_ID']

        with connection.cursor() as cursor:
            # Deduct budget from buyer
            cursor.execute("""
                UPDATE team SET budget = budget - %s WHERE team_ID = %s
            """, [offer['offered_price'], buyer_team_id])

            # Add money to seller (if any)
            if offer['seller_team_ID']:
                cursor.execute("""
                    UPDATE team SET budget = budget + %s WHERE team_ID = %s
                """, [offer['offered_price'], offer['seller_team_ID']])

                # Deactivate old contract
                cursor.execute("""
                    UPDATE player_contract SET is_active = FALSE 
                    WHERE player_ID = %s AND team_ID = %s
                """, [offer['player_ID'], offer['seller_team_ID']])

            # Find available jersey number
            existing_jerseys = execute_query(
                "SELECT jersey_number FROM player_contract WHERE team_ID = %s AND is_active = TRUE",
                [buyer_team_id]
            )
            used = {r['jersey_number'] for r in existing_jerseys}
            jersey = 1
            while jersey in used:
                jersey += 1

            # Create new contract
            contract_id = uuid.uuid4().hex[:8]
            cursor.execute("""
                INSERT INTO player_contract 
                (contract_ID, player_ID, team_ID, jersey_number, wage, 
                 contract_start_date, contract_end_date, is_active)
                VALUES (%s, %s, %s, %s, %s, CURDATE(), %s, TRUE)
            """, [contract_id, offer['player_ID'], buyer_team_id, jersey,
                  offer['offered_wage'], offer['offered_contract_end_date']])

            # Update offer status
            cursor.execute(
                "UPDATE transfer_offer SET status = 'accepted' WHERE offer_ID = %s",
                [offer_id]
            )

            # Deactivate listing
            cursor.execute(
                "UPDATE market_listing SET is_active = FALSE WHERE listing_ID = %s",
                [offer['listing_ID']]
            )

            # Reject all other offers for this listing
            cursor.execute("""
                UPDATE transfer_offer SET status = 'rejected' 
                WHERE listing_ID = %s AND offer_ID != %s AND status = 'pending'
            """, [offer['listing_ID'], offer_id])

        return {'message': 'Transfer completed', 'contract_id': contract_id}

    @staticmethod
    def release_player(coach_id: str, player_id: str):
        """Release a player during transfer window."""
        team_info = CoachModel.get_team_info(coach_id)
        if not team_info:
            raise ValueError("Coach has no team")

        if not team_info['is_transfer_window_open']:
            raise ValueError("Can only release players during transfer window")

        with connection.cursor() as cursor:
            # Deactivate contract
            cursor.execute("""
                UPDATE player_contract SET is_active = FALSE 
                WHERE player_ID = %s AND team_ID = %s AND is_active = TRUE
            """, [player_id, team_info['team_ID']])

            # Add player to market
            listing_id = uuid.uuid4().hex[:8]
            market_value = execute_query(
                "SELECT market_value FROM player WHERE user_ID = %s",
                [player_id]
            )[0]['market_value']

            cursor.execute("""
                INSERT INTO market_listing (listing_ID, player_ID, seller_team_ID, 
                                           asking_price, listed_date, is_active)
                VALUES (%s, %s, %s, %s, CURDATE(), TRUE)
            """, [listing_id, player_id, team_info['team_ID'], market_value])

        return {'message': 'Player released to market'}

    # ============================================
    # TRAINING
    # ============================================

    @staticmethod
    def create_training(coach_id: str, training_type: str, day: int, month: int, 
                        year: int, duration: int, description: str, player_ids: List[str]):
        """Create a training session and invite players."""
        team_id = CoachModel.get_coach_team(coach_id)
        if not team_id:
            raise ValueError("Coach has no team")

        training_id = uuid.uuid4().hex[:8]

        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO training_session 
                (training_ID, team_ID, coach_ID, training_type, training_day, 
                 training_month, training_year, duration_minutes, description)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, [training_id, team_id, coach_id, training_type, day, month, year, 
                  duration, description])

            # Add player invitations
            for player_id in player_ids:
                participation_id = uuid.uuid4().hex[:8]
                cursor.execute("""
                    INSERT INTO training_participation 
                    (participation_ID, training_ID, player_ID, response, attended)
                    VALUES (%s, %s, %s, 'pending', FALSE)
                """, [participation_id, training_id, player_id])

        return training_id

    @staticmethod
    def get_trainings(coach_id: str):
        """Get all trainings for coach's team."""
        team_id = CoachModel.get_coach_team(coach_id)
        if not team_id:
            return []

        sql = """
            SELECT 
                ts.training_ID, ts.training_type, ts.training_day, ts.training_month,
                ts.training_year, ts.duration_minutes, ts.description,
                COUNT(tp.player_ID) as invited_count,
                SUM(CASE WHEN tp.response = 'attending' THEN 1 ELSE 0 END) as confirmed_count,
                SUM(CASE WHEN tp.attended = TRUE THEN 1 ELSE 0 END) as attended_count
            FROM training_session ts
            LEFT JOIN training_participation tp ON ts.training_ID = tp.training_ID
            WHERE ts.team_ID = %s
            GROUP BY ts.training_ID
            ORDER BY ts.training_year DESC, ts.training_month DESC, ts.training_day DESC
        """
        return execute_query(sql, [team_id])

    @staticmethod
    def get_training_participants(training_id: str):
        """Get participants for a training."""
        sql = """
            SELECT 
                tp.participation_ID, tp.player_ID, u.user_name,
                tp.response, tp.attended, p.position
            FROM training_participation tp
            JOIN player p ON tp.player_ID = p.user_ID
            JOIN user u ON p.user_ID = u.user_ID
            WHERE tp.training_ID = %s
        """
        return execute_query(sql, [training_id])

    # ============================================
    # MATCH ROSTER
    # ============================================

    @staticmethod
    def get_upcoming_matches(coach_id: str):
        """Get upcoming matches for coach's team."""
        team_info = CoachModel.get_team_info(coach_id)
        if not team_info:
            return []

        sql = """
            SELECT 
                m.match_ID, m.match_week, m.match_day, m.match_month, m.match_year,
                m.status, m.home_lineup_submitted, m.away_lineup_submitted,
                m.home_team_ID, ht.name as home_team_name,
                m.away_team_ID, at.name as away_team_name,
                u.user_name as referee_name
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            LEFT JOIN user u ON m.referee_ID = u.user_ID
            WHERE m.league_ID = %s 
            AND (m.home_team_ID = %s OR m.away_team_ID = %s)
            AND m.status IN ('scheduled', 'lineup_pending', 'ready')
            ORDER BY m.match_year, m.match_month, m.match_day
        """
        return execute_query(sql, [team_info['league_ID'], team_info['team_ID'], team_info['team_ID']])

    @staticmethod
    def can_submit_lineup(coach_id: str, match_id: str):
        """Check if coach can submit lineup for a match."""
        team_info = CoachModel.get_team_info(coach_id)
        if not team_info:
            return False, "Coach has no team"

        # Get match
        match = execute_query("""
            SELECT * FROM `match` WHERE match_ID = %s
        """, [match_id])

        if not match:
            return False, "Match not found"

        match = match[0]

        # Check team is in match
        is_home = match['home_team_ID'] == team_info['team_ID']
        is_away = match['away_team_ID'] == team_info['team_ID']

        if not is_home and not is_away:
            return False, "Your team is not in this match"

        # Check if already submitted
        if is_home and match['home_lineup_submitted']:
            return False, "Lineup already submitted"
        if is_away and match['away_lineup_submitted']:
            return False, "Lineup already submitted"

        # Check previous match is completed
        prev_match = execute_query("""
            SELECT match_ID, status FROM `match`
            WHERE league_ID = %s 
            AND (home_team_ID = %s OR away_team_ID = %s)
            AND match_week < %s
            ORDER BY match_week DESC
            LIMIT 1
        """, [team_info['league_ID'], team_info['team_ID'], team_info['team_ID'], match['match_week']])

        if prev_match and prev_match[0]['status'] != 'completed':
            return False, "Previous match results not yet announced"

        return True, "OK"

    @staticmethod
    def submit_lineup(coach_id: str, match_id: str, player_ids: List[str]):
        """Submit lineup for a match (6 players)."""
        if len(player_ids) != 6:
            raise ValueError("Lineup must have exactly 6 players")

        can_submit, reason = CoachModel.can_submit_lineup(coach_id, match_id)
        if not can_submit:
            raise ValueError(reason)

        team_info = CoachModel.get_team_info(coach_id)
        team_id = team_info['team_ID']

        # Check match
        match = execute_query("SELECT * FROM `match` WHERE match_ID = %s", [match_id])[0]
        is_home = match['home_team_ID'] == team_id

        # Validate players
        for player_id in player_ids:
            # Check player is in team
            contract = execute_query("""
                SELECT * FROM player_contract 
                WHERE player_ID = %s AND team_ID = %s AND is_active = TRUE
            """, [player_id, team_id])

            if not contract:
                raise ValueError(f"Player {player_id} not in your team")

            # Check not suspended
            suspended = execute_query("""
                SELECT * FROM player_card_status 
                WHERE player_ID = %s AND league_ID = %s AND suspension_matches_remaining > 0
            """, [player_id, team_info['league_ID']])

            if suspended:
                raise ValueError(f"Player {player_id} is suspended")

            # Check not injured (unless approved)
            injured = execute_query("""
                SELECT * FROM player_injury 
                WHERE player_ID = %s AND is_recovered = FALSE
            """, [player_id])

            if injured:
                # Check if medical approval exists
                approval = execute_query("""
                    SELECT * FROM medical_approval 
                    WHERE player_ID = %s AND match_ID = %s AND status = 'approved'
                """, [player_id, match_id])

                if not approval:
                    raise ValueError(f"Player {player_id} is injured and not approved")

        with connection.cursor() as cursor:
            # Add players to roster
            for player_id in player_ids:
                roster_id = uuid.uuid4().hex[:8]
                cursor.execute("""
                    INSERT INTO match_roster 
                    (roster_ID, match_ID, player_ID, team_ID, is_starting)
                    VALUES (%s, %s, %s, %s, TRUE)
                """, [roster_id, match_id, player_id, team_id])

            # Update match
            if is_home:
                cursor.execute(
                    "UPDATE `match` SET home_lineup_submitted = TRUE WHERE match_ID = %s",
                    [match_id]
                )
            else:
                cursor.execute(
                    "UPDATE `match` SET away_lineup_submitted = TRUE WHERE match_ID = %s",
                    [match_id]
                )

            # Check if both lineups submitted
            cursor.execute("SELECT * FROM `match` WHERE match_ID = %s", [match_id])
            updated_match = cursor.fetchone()
            # Note: cursor returns tuple, need to check indices
            # For simplicity, just update status if both submitted
            cursor.execute("""
                UPDATE `match` SET status = 'ready' 
                WHERE match_ID = %s AND home_lineup_submitted = TRUE AND away_lineup_submitted = TRUE
            """, [match_id])

        return {'message': 'Lineup submitted'}

    @staticmethod
    def request_medical_approval(coach_id: str, player_id: str, match_id: str):
        """Request medical approval for an injured player."""
        team_id = CoachModel.get_coach_team(coach_id)
        if not team_id:
            raise ValueError("Coach has no team")

        # Check player is injured
        injury = execute_query("""
            SELECT * FROM player_injury 
            WHERE player_ID = %s AND is_recovered = FALSE
        """, [player_id])

        if not injury:
            raise ValueError("Player is not injured")

        # Check existing approval
        existing = execute_query("""
            SELECT * FROM medical_approval 
            WHERE player_ID = %s AND match_ID = %s
        """, [player_id, match_id])

        if existing:
            raise ValueError("Approval already requested")

        approval_id = uuid.uuid4().hex[:8]
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO medical_approval 
                (approval_ID, player_ID, match_ID, coach_ID, status)
                VALUES (%s, %s, %s, %s, 'pending')
            """, [approval_id, player_id, match_id, coach_id])

        return approval_id

    # ============================================
    # FIXTURES & STANDINGS
    # ============================================

    @staticmethod
    def get_fixtures(coach_id: str):
        """Get all fixtures for the team's league."""
        team_info = CoachModel.get_team_info(coach_id)
        if not team_info:
            return []

        sql = """
            SELECT 
                m.match_ID, m.match_week, m.match_day, m.match_month, m.match_year,
                m.home_score, m.away_score, m.status,
                m.home_team_ID, ht.name as home_team_name,
                m.away_team_ID, at.name as away_team_name,
                CASE WHEN m.home_team_ID = %s OR m.away_team_ID = %s THEN TRUE ELSE FALSE END as is_my_match
            FROM `match` m
            JOIN team ht ON m.home_team_ID = ht.team_ID
            JOIN team at ON m.away_team_ID = at.team_ID
            WHERE m.league_ID = %s
            ORDER BY m.match_year, m.match_month, m.match_day
        """
        return execute_query(sql, [team_info['team_ID'], team_info['team_ID'], team_info['league_ID']])

    @staticmethod
    def get_standings(coach_id: str):
        """Get league standings."""
        team_info = CoachModel.get_team_info(coach_id)
        if not team_info:
            return []

        sql = """
            SELECT * FROM league_standings 
            WHERE league_ID = %s 
            ORDER BY points DESC, goal_difference DESC, goals_for DESC
        """
        return execute_query(sql, [team_info['league_ID']])

    @staticmethod
    def get_match_events(match_id: str):
        """Get match events for a completed match."""
        sql = """
            SELECT me.*, u.user_name as player_name
            FROM match_event me
            JOIN user u ON me.player_ID = u.user_ID
            WHERE me.match_ID = %s
            ORDER BY me.event_minute
        """
        return execute_query(sql, [match_id])

