-- =====================================================
-- TRIGGERS FOR AUTOMATIC TRAINING ATTENDANCE
-- =====================================================
-- This file must be executed after init.sql
-- It uses DELIMITER which only works via MySQL client

-- Drop trigger if exists (for re-creation on restart)
DROP TRIGGER IF EXISTS trg_check_training_deadlines;

DELIMITER /
/

-- Trigger: Check training deadlines when system date advances
-- When admin advances the day (updates app_state), this trigger:
-- 1. Marks invited players as no_response + attended=false if deadline passed
-- 2. Marks accepted players as attended=true when training day passes
-- 3. Marks declined players as attended=false
-- 4. Updates training status to 'completed'
CREATE TRIGGER trg_check_training_deadlines
AFTER UPDATE ON app_state
FOR EACH ROW
BEGIN
    -- Mark no_response for trainings where deadline passed without response
    -- Deadline: Training day (inclusive) - if player hasn't responded by training day, they miss it
    UPDATE training_participation tp
    INNER JOIN training t ON tp.training_ID = t.training_ID
    SET tp.status = 'no_response', tp.attended = FALSE
    WHERE tp.status = 'invited'
      AND t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
    
    -- Mark attended=true for accepted invitations when training day passes
    UPDATE training_participation tp
    INNER JOIN training t ON tp.training_ID = t.training_ID
    SET tp.attended = TRUE
    WHERE tp.status = 'accepted'
      AND tp.attended IS NULL
      AND t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
    
    -- Mark declined invitations as not attended
    UPDATE training_participation tp
    INNER JOIN training t ON tp.training_ID = t.training_ID
    SET tp.attended = FALSE
    WHERE tp.status = 'declined'
      AND tp.attended IS NULL
      AND t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
    
    -- Mark training as completed when training day passes
    UPDATE training t
    SET t.status = 'completed'
    WHERE t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
END
/
/

-- =====================================================
-- TRIGGER: Contract Expiry and Auto-Marketplace Listing
-- =====================================================
-- When system date advances:
-- 1. Find expired contracts (end_date < current_date)
-- 2. Deactivate contract
-- 3. Set player's team_ID = NULL (becomes free agent)
-- 4. Create market_listing with listing_type = 'free_agent'

DROP TRIGGER IF EXISTS trg_contract_expiry / /

CREATE TRIGGER trg_contract_expiry
AFTER UPDATE ON app_state
FOR EACH ROW
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_player_id VARCHAR(20);
    DECLARE v_contract_id VARCHAR(20);
    DECLARE v_market_value DECIMAL(15,2);
    DECLARE v_listing_id VARCHAR(20);
    
    -- Cursor for expired contracts
    DECLARE expired_cursor CURSOR FOR
        SELECT pc.contract_ID, pc.player_ID, p.market_value
        FROM player_contract pc
        JOIN player p ON pc.player_ID = p.player_ID
        WHERE pc.is_active = TRUE
          AND (pc.end_year < NEW.current_year
               OR (pc.end_year = NEW.current_year AND pc.end_month < NEW.current_month)
               OR (pc.end_year = NEW.current_year AND pc.end_month = NEW.current_month 
                   AND pc.end_day < NEW.current_day));
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    OPEN expired_cursor;
    
    read_loop: LOOP
        FETCH expired_cursor INTO v_contract_id, v_player_id, v_market_value;
        IF done THEN
            LEAVE read_loop;
        END IF;
        
        -- 1. Deactivate the expired contract
        UPDATE player_contract 
        SET is_active = FALSE 
        WHERE contract_ID = v_contract_id;
        
        -- 2. Remove player from team (becomes free agent)
        UPDATE player 
        SET team_ID = NULL 
        WHERE player_ID = v_player_id;
        
        -- 3. Cancel any existing active listings for this player
        UPDATE market_listing 
        SET is_active = FALSE 
        WHERE player_ID = v_player_id AND is_active = TRUE;
        
        -- 4. Create new market listing as free agent
        SET v_listing_id = CONCAT('LST', SUBSTRING(MD5(RAND()), 1, 8));
        
        INSERT INTO market_listing (
            listing_ID, player_ID, listing_type, listed_by_team_ID,
            asking_price, is_active, listed_day, listed_month, listed_year
        ) VALUES (
            v_listing_id, v_player_id, 'free_agent', NULL,
            v_market_value, TRUE, NEW.current_day, NEW.current_month, NEW.current_year
        );
        
        -- 5. Cancel any pending offers for this player (they're now free agent)
        UPDATE transfer_offer
        SET status = 'cancelled'
        WHERE player_ID = v_player_id AND status = 'pending';
        
    END LOOP;
    
    CLOSE expired_cursor;
END
/
/

-- =====================================================
-- TRIGGER: Season Start - Remove Team Players from Market
-- =====================================================
-- When a season starts (is_started changes from FALSE to TRUE):
-- 1. Deactivate all team_sale listings for teams in that league
-- 2. Cancel all pending offers for those players
-- Only free agents remain on the market

DROP TRIGGER IF EXISTS trg_season_start_market_cleanup / /

CREATE TRIGGER trg_season_start_market_cleanup
AFTER UPDATE ON season
FOR EACH ROW
BEGIN
    -- Only trigger when season is started (is_started changes from FALSE to TRUE)
    IF NEW.is_started = TRUE AND OLD.is_started = FALSE THEN
        -- Deactivate all team_sale listings for teams in this league
        UPDATE market_listing ml
        JOIN player p ON ml.player_ID = p.player_ID
        JOIN team t ON p.team_ID = t.team_ID
        SET ml.is_active = FALSE
        WHERE t.league_ID = NEW.league_ID
          AND ml.listing_type = 'team_sale'
          AND ml.is_active = TRUE;
        
        -- Cancel all pending offers for team players in this league
        UPDATE transfer_offer o
        JOIN player p ON o.player_ID = p.player_ID
        JOIN team t ON p.team_ID = t.team_ID
        SET o.status = 'cancelled'
        WHERE t.league_ID = NEW.league_ID
          AND o.status = 'pending';
    END IF;
END
/
/

DELIMITER;