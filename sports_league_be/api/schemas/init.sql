-- =====================================================
-- SPORTS LEAGUE MANAGEMENT SYSTEM - DATABASE SCHEMA
-- Version: 2.0 (Complete Rewrite)
-- =====================================================

-- =====================================================
-- GLOBAL APP STATE (System Date)
-- =====================================================
CREATE TABLE IF NOT EXISTS app_state (
    id INT PRIMARY KEY DEFAULT 1,
    current_day INT NOT NULL DEFAULT 1,
    current_month INT NOT NULL DEFAULT 1,
    current_year INT NOT NULL DEFAULT 2025,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT single_row CHECK (id = 1)
);

-- =====================================================
-- USER TABLE (Base for all roles)
-- =====================================================
CREATE TABLE IF NOT EXISTS user (
    user_ID VARCHAR(20) PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'player', 'coach', 'referee', 'medical_staff') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =====================================================
-- ID SEQUENCES (for safe incremental IDs)
-- =====================================================
CREATE TABLE IF NOT EXISTS id_sequences (
    name VARCHAR(50) PRIMARY KEY,
    next_val INT NOT NULL
);

-- =====================================================
-- LEAGUE TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS league (
    league_ID VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    country VARCHAR(100),
    -- Budget increase per season (set by admin at creation)
    season_budget_increase DECIMAL(15,2) NOT NULL DEFAULT 1000000.00,
    -- Created date (snapshot of app_state when league was created)
    created_day INT NOT NULL,
    created_month INT NOT NULL,
    created_year INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =====================================================
-- SEASON TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS season (
    season_ID VARCHAR(20) PRIMARY KEY,
    league_ID VARCHAR(20) NOT NULL,
    season_number INT NOT NULL DEFAULT 1,
    -- Season status
    is_started BOOLEAN DEFAULT FALSE,
    is_finished BOOLEAN DEFAULT FALSE,
    -- Start date (set when season is started)
    start_day INT,
    start_month INT,
    start_year INT,
    -- End date (set when season finishes)
    end_day INT,
    end_month INT,
    end_year INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (league_ID) REFERENCES league(league_ID) ON DELETE CASCADE,
    UNIQUE KEY unique_league_season (league_ID, season_number)
);

-- =====================================================
-- TEAM TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS team (
    team_ID VARCHAR(20) PRIMARY KEY,
    league_ID VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    budget DECIMAL(15,2) NOT NULL DEFAULT 10000000.00,
    -- Stadium info
    stadium_name VARCHAR(100),
    stadium_city VARCHAR(100),
    stadium_capacity INT DEFAULT 50000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (league_ID) REFERENCES league(league_ID) ON DELETE CASCADE
);

-- =====================================================
-- REFEREE TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS referee (
    referee_ID VARCHAR(20) PRIMARY KEY,
    user_ID VARCHAR(20) NOT NULL UNIQUE,
    league_ID VARCHAR(20) NOT NULL,
    licence_no VARCHAR(50),
    years_of_experience INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_ID) REFERENCES user(user_ID) ON DELETE CASCADE,
    FOREIGN KEY (league_ID) REFERENCES league(league_ID) ON DELETE CASCADE
);

-- =====================================================
-- COACH TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS coach (
    coach_ID VARCHAR(20) PRIMARY KEY,
    user_ID VARCHAR(20) NOT NULL UNIQUE,
    team_ID VARCHAR(20) NOT NULL UNIQUE, -- Each team has exactly one coach
    years_of_experience INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_ID) REFERENCES user(user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE
);

-- =====================================================
-- MEDICAL STAFF TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS medical_staff (
    medical_staff_ID VARCHAR(20) PRIMARY KEY,
    user_ID VARCHAR(20) NOT NULL UNIQUE,
    team_ID VARCHAR(20) NOT NULL UNIQUE, -- Each team has exactly one medical staff
    specialization VARCHAR(100),
    years_of_experience INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_ID) REFERENCES user(user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE
);

-- =====================================================
-- PLAYER TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS player (
    player_ID VARCHAR(20) PRIMARY KEY,
    user_ID VARCHAR(20) NOT NULL UNIQUE,
    team_ID VARCHAR(20), -- NULL means free agent (no team)
    position VARCHAR(50),
    jersey_number INT,
    nationality VARCHAR(100),
    age INT,
    -- Market value (price when free agent sells themselves)
    market_value DECIMAL(15,2) NOT NULL DEFAULT 1000000.00,
    preferred_league_ID VARCHAR(20),
    -- Injury status
    is_injured BOOLEAN DEFAULT FALSE,
    injury_description VARCHAR(255),
    injury_recovery_day INT,
    injury_recovery_month INT,
    injury_recovery_year INT,
    -- Red card suspension (if true, player cannot play next match)
    is_suspended BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_ID) REFERENCES user(user_ID) ON DELETE CASCADE,
    FOREIGN KEY (preferred_league_ID) REFERENCES league(league_ID),
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE SET NULL
);

-- =====================================================
-- PLAYER CONTRACT TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS player_contract (
    contract_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    -- Contract dates
    start_day INT NOT NULL,
    start_month INT NOT NULL,
    start_year INT NOT NULL,
    end_day INT NOT NULL,
    end_month INT NOT NULL,
    end_year INT NOT NULL,
    -- Wage per season
    wage DECIMAL(15,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE
);

-- =====================================================
-- MARKET LISTING TABLE (Players listed for sale)
-- =====================================================
CREATE TABLE IF NOT EXISTS market_listing (
    listing_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    -- Listing type: 'team_sale' (coach selling) or 'free_agent' (player listing themselves)
    listing_type ENUM('team_sale', 'free_agent') NOT NULL,
    -- Who listed: coach (team_ID) or player themselves (NULL for free agent)
    listed_by_team_ID VARCHAR(20),
    asking_price DECIMAL(15,2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    listed_day INT NOT NULL,
    listed_month INT NOT NULL,
    listed_year INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (listed_by_team_ID) REFERENCES team(team_ID) ON DELETE SET NULL
);

-- =====================================================
-- TRANSFER OFFER TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS transfer_offer (
    offer_ID VARCHAR(20) PRIMARY KEY,
    listing_ID VARCHAR(20), -- NULL if direct offer to free agent
    player_ID VARCHAR(20) NOT NULL,
    -- Offering team/coach
    offering_team_ID VARCHAR(20) NOT NULL,
    offered_price DECIMAL(15,2) NOT NULL,
    offered_wage DECIMAL(15,2) DEFAULT 0,
    -- Contract end date offered
    contract_end_day INT NOT NULL,
    contract_end_month INT NOT NULL,
    contract_end_year INT NOT NULL,
    -- Status: pending, accepted, rejected, cancelled
    status ENUM('pending', 'accepted', 'rejected', 'cancelled') DEFAULT 'pending',
    -- For team sales, auto-accept if buyer accepts
    -- For free agents, player decides
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_ID) REFERENCES market_listing(listing_ID) ON DELETE SET NULL,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (offering_team_ID) REFERENCES team(team_ID) ON DELETE CASCADE
);

-- =====================================================
-- MATCH TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS `match` (
    match_ID VARCHAR(20) PRIMARY KEY,
    season_ID VARCHAR(20) NOT NULL,
    league_ID VARCHAR(20) NOT NULL,
    home_team_ID VARCHAR(20) NOT NULL,
    away_team_ID VARCHAR(20) NOT NULL,
    referee_ID VARCHAR(20), -- Assigned by admin
    -- Match schedule
    match_day INT NOT NULL,
    match_month INT NOT NULL,
    match_year INT NOT NULL,
    match_week INT NOT NULL, -- Week number in season
    -- Scores
    home_score INT DEFAULT 0,
    away_score INT DEFAULT 0,
    -- Status: scheduled, lineup_submitted, in_progress, completed
    status ENUM('scheduled', 'lineup_pending', 'lineup_submitted', 'in_progress', 'completed') DEFAULT 'scheduled',
    -- Lineup submission flags
    home_lineup_submitted BOOLEAN DEFAULT FALSE,
    away_lineup_submitted BOOLEAN DEFAULT FALSE,
    -- Suspended players for this match (comma-separated player IDs)
    home_suspended_players TEXT DEFAULT NULL,
    away_suspended_players TEXT DEFAULT NULL,
    -- Match reported by referee
    is_reported BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (season_ID) REFERENCES season(season_ID) ON DELETE CASCADE,
    FOREIGN KEY (league_ID) REFERENCES league(league_ID) ON DELETE CASCADE,
    FOREIGN KEY (home_team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (away_team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (referee_ID) REFERENCES referee(referee_ID) ON DELETE SET NULL
);

-- =====================================================
-- MATCH LINEUP TABLE (5 players per team per match)
-- =====================================================
CREATE TABLE IF NOT EXISTS match_lineup (
    lineup_ID VARCHAR(20) PRIMARY KEY,
    match_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    player_ID VARCHAR(20) NOT NULL,
    -- Is this player a starter or substitute
    is_starter BOOLEAN DEFAULT TRUE,
    -- Position in lineup
    position_order INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    UNIQUE KEY unique_match_player (match_ID, player_ID)
);

-- =====================================================
-- MATCH EVENT TABLE (Goals, Cards, Substitutions, etc.)
-- =====================================================
CREATE TABLE IF NOT EXISTS match_event (
    event_ID VARCHAR(20) PRIMARY KEY,
    match_ID VARCHAR(20) NOT NULL,
    -- Event type
    event_type ENUM('goal', 'assist', 'yellow_card', 'red_card', 'substitution_in', 'substitution_out', 'injury', 'corner', 'throw_in') NOT NULL,
    -- Player involved
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    -- For substitution: related player (who came in/out)
    related_player_ID VARCHAR(20),
    -- Minute of event (1-90)
    event_minute INT NOT NULL CHECK (event_minute >= 1 AND event_minute <= 90),
    -- Additional notes
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (related_player_ID) REFERENCES player(player_ID) ON DELETE SET NULL
);

-- =====================================================
-- RED CARD SUSPENSION TABLE
-- Tracks red card suspensions and which match the player is banned from
-- =====================================================
CREATE TABLE IF NOT EXISTS red_card_suspension (
    suspension_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    -- The match where red card was given
    red_card_match_ID VARCHAR(20) NOT NULL,
    -- The referee who gave the red card
    referee_ID VARCHAR(20) NOT NULL,
    -- The match event ID (link to match_event table)
    red_card_event_ID VARCHAR(20) NOT NULL,
    -- The match where player is suspended (team's next match)
    suspended_for_match_ID VARCHAR(20) NOT NULL,
    -- Status: active (not served yet), served (match completed)
    status ENUM('active', 'served') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (red_card_match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (referee_ID) REFERENCES referee(referee_ID) ON DELETE CASCADE,
    FOREIGN KEY (red_card_event_ID) REFERENCES match_event(event_ID) ON DELETE CASCADE,
    FOREIGN KEY (suspended_for_match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE
);

-- =====================================================
-- MEDICAL APPROVAL REQUEST TABLE
-- (Coach requests medical staff approval for injured player)
-- =====================================================
CREATE TABLE IF NOT EXISTS medical_approval_request (
    request_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    match_ID VARCHAR(20) NOT NULL,
    -- Requested by coach
    coach_ID VARCHAR(20) NOT NULL,
    -- Status: pending, approved, rejected, expired (if match day passed)
    status ENUM('pending', 'approved', 'rejected', 'expired') DEFAULT 'pending',
    -- Medical staff response
    responded_by VARCHAR(20), -- medical_staff_ID
    response_notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (coach_ID) REFERENCES coach(coach_ID) ON DELETE CASCADE,
    FOREIGN KEY (responded_by) REFERENCES medical_staff(medical_staff_ID) ON DELETE SET NULL
);

-- =====================================================
-- TRAINING TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS training (
    training_ID VARCHAR(20) PRIMARY KEY,
    team_ID VARCHAR(20) NOT NULL,
    coach_ID VARCHAR(20) NOT NULL,
    -- Training date
    training_day INT NOT NULL,
    training_month INT NOT NULL,
    training_year INT NOT NULL,
    training_time VARCHAR(10) DEFAULT '10:00',
    -- Training details
    training_type VARCHAR(100),
    description VARCHAR(255),
    duration_minutes INT DEFAULT 90,
    -- Status: scheduled, completed, cancelled
    status ENUM('scheduled', 'completed', 'cancelled') DEFAULT 'scheduled',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (coach_ID) REFERENCES coach(coach_ID) ON DELETE CASCADE
);

-- =====================================================
-- TRAINING PARTICIPATION TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS training_participation (
    participation_ID VARCHAR(20) PRIMARY KEY,
    training_ID VARCHAR(20) NOT NULL,
    player_ID VARCHAR(20) NOT NULL,
    -- Invitation status: invited, accepted, declined, no_response
    status ENUM('invited', 'accepted', 'declined', 'no_response') DEFAULT 'invited',
    -- Did player actually attend (set after training day passes)
    attended BOOLEAN,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (training_ID) REFERENCES training(training_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    UNIQUE KEY unique_training_player (training_ID, player_ID)
);

-- =====================================================
-- VIEWS FOR CONVENIENCE
-- =====================================================

-- Match view (to avoid backtick escaping issues)
CREATE OR REPLACE VIEW match_view AS SELECT * FROM `match`;

-- Player statistics view
CREATE OR REPLACE VIEW player_season_stats AS
SELECT
    p.player_ID,
    p.user_ID,
    u.user_name as player_name,
    p.team_ID,
    t.name as team_name,
    s.season_ID,
    s.league_ID,
    COUNT(DISTINCT ml.match_ID) as matches_played,
    COALESCE(SUM(CASE WHEN me.event_type = 'goal' THEN 1 ELSE 0 END), 0) as goals,
    COALESCE(SUM(CASE WHEN me.event_type = 'assist' THEN 1 ELSE 0 END), 0) as assists,
    COALESCE(SUM(CASE WHEN me.event_type = 'yellow_card' THEN 1 ELSE 0 END), 0) as yellow_cards,
    COALESCE(SUM(CASE WHEN me.event_type = 'red_card' THEN 1 ELSE 0 END), 0) as red_cards,
    COALESCE(SUM(CASE WHEN me.event_type = 'corner' THEN 1 ELSE 0 END), 0) as corners,
    COALESCE(SUM(CASE WHEN me.event_type = 'throw_in' THEN 1 ELSE 0 END), 0) as throw_ins
FROM player p
    JOIN user u ON p.user_ID = u.user_ID
    LEFT JOIN team t ON p.team_ID = t.team_ID
    LEFT JOIN match_lineup ml ON p.player_ID = ml.player_ID
LEFT JOIN `match` m ON ml.match_ID = m.match_ID AND m.status = 'completed'
    LEFT JOIN season s ON m.season_ID = s.season_ID
LEFT JOIN match_event me ON p.player_ID = me.player_ID AND me.match_ID = m.match_ID
GROUP BY p.player_ID, p.user_ID, u.user_name, p.team_ID, t.name, s.season_ID, s.league_ID;

-- League standings view
CREATE OR REPLACE VIEW league_standings AS
SELECT
    t.team_ID,
    t.name as team_name,
    t.league_ID,
    s.season_ID,
    COUNT(CASE WHEN (m.home_team_ID = t.team_ID AND m.home_score > m.away_score) OR 
                    (m.away_team_ID = t.team_ID AND m.away_score > m.home_score) THEN 1 END) as wins,
    COUNT(CASE WHEN m.home_score = m.away_score THEN 1 END) as draws,
    COUNT(CASE WHEN (m.home_team_ID = t.team_ID AND m.home_score < m.away_score) OR 
                    (m.away_team_ID = t.team_ID AND m.away_score < m.home_score) THEN 1 END) as losses,
    COALESCE(SUM(CASE WHEN m.home_team_ID = t.team_ID THEN m.home_score ELSE m.away_score END), 0) as goals_for,
    COALESCE(SUM(CASE WHEN m.home_team_ID = t.team_ID THEN m.away_score ELSE m.home_score END), 0) as goals_against,
    COUNT(CASE WHEN (m.home_team_ID = t.team_ID AND m.home_score > m.away_score) OR 
                    (m.away_team_ID = t.team_ID AND m.away_score > m.home_score) THEN 1 END) * 3 +
    COUNT(CASE WHEN m.home_score = m.away_score THEN 1 END) as points
FROM team t
LEFT JOIN `match` m ON (m.home_team_ID = t.team_ID OR m.away_team_ID = t.team_ID) AND m.status = 'completed'
    LEFT JOIN season s ON m.season_ID = s.season_ID
GROUP BY t.team_ID, t.name, t.league_ID, s.season_ID;

CREATE TABLE IF NOT EXISTS transfer_activity (
    activity_ID VARCHAR(20) PRIMARY KEY,
    -- Who this activity is for
    coach_user_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    -- Activity type: offer_accepted, offer_rejected, offer_cancelled, player_sold, listing_cancelled
    activity_type ENUM(
        'offer_accepted',
        'offer_rejected',
        'offer_cancelled',
        'player_sold',
        'listing_cancelled'
    ) NOT NULL,
    -- Transfer details
    player_ID VARCHAR(20) NOT NULL,
    player_name VARCHAR(100),
    -- Other party info
    other_team_ID VARCHAR(20),
    other_team_name VARCHAR(100),
    other_coach_name VARCHAR(100),
    -- Financial details
    transfer_price DECIMAL(15, 2),
    wage DECIMAL(15, 2),
    -- Contract details
    contract_end_day INT,
    contract_end_month INT,
    contract_end_year INT,
    -- Message to display
    message TEXT,
    -- When it happened
    activity_day INT NOT NULL,
    activity_month INT NOT NULL,
    activity_year INT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (coach_user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (player_ID) ON DELETE CASCADE
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
-- =====================================================
-- INITIAL APP STATE
-- =====================================================
INSERT INTO app_state (id, current_day, current_month, current_year) 
SELECT 1, 10, 1, 2025
WHERE NOT EXISTS (SELECT 1 FROM app_state WHERE id = 1);
-- =====================================================
-- TRIGGERS
-- =====================================================
-- Triggers are defined in triggers.sql (separate file)
-- This is because DELIMITER command only works via MySQL client,
-- not through Django's SQL executor
-- Migration: Add injury table for tracking player injuries with details
-- This table stores injury history with severity levels based on recovery days

CREATE TABLE IF NOT EXISTS injury (
    injury_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    
    -- Injury details
    injury_type VARCHAR(100) NULL COMMENT 'Type of injury: Muscle Strain, Fracture, etc. NULL until medical staff fills it.',
    injury_description TEXT COMMENT 'Additional notes about the injury',
    severity ENUM('minor', 'moderate', 'serious', 'severe', 'critical') NULL 
        COMMENT 'minor=1-3 days, moderate=4-7 days, serious=8-14 days, severe=15-30 days, critical=30+ days',
    
    -- Injury date (when injury occurred)
    injury_day INT NOT NULL,
    injury_month INT NOT NULL,
    injury_year INT NOT NULL,
    
    -- Expected recovery date (calculated from injury date + recovery days)
    recovery_day INT NOT NULL,
    recovery_month INT NOT NULL,
    recovery_year INT NOT NULL,
    recovery_days INT NOT NULL COMMENT 'Total days for recovery',
    
    -- Optional: match where injury occurred (if from a match)
    match_ID VARCHAR(20) NULL COMMENT 'Match where injury occurred, if applicable',
    recorded_by_referee_ID VARCHAR(20) NULL COMMENT 'Referee who recorded injury during match',
    
    -- Medical staff who processed/recorded this injury
    medical_staff_ID VARCHAR(20) NULL COMMENT 'Medical staff who recorded or processed the injury',
    
    -- Status
    status ENUM('active', 'recovered') DEFAULT 'active' COMMENT 'active = still injured, recovered = healed',
    
    -- Track if medical staff has filled in details
    medical_details_filled BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'TRUE when medical staff has filled in injury_type and recovery details',
    
    -- Actual recovery date (set when player is marked as recovered)
    actual_recovery_day INT NULL,
    actual_recovery_month INT NULL,
    actual_recovery_year INT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE SET NULL,
    FOREIGN KEY (recorded_by_referee_ID) REFERENCES referee(referee_ID) ON DELETE SET NULL,
    FOREIGN KEY (medical_staff_ID) REFERENCES medical_staff(medical_staff_ID) ON DELETE SET NULL,
    
    INDEX idx_player_status (player_ID, status),
    INDEX idx_team_status (team_ID, status),
    INDEX idx_injury_date (injury_year, injury_month, injury_day),
    INDEX idx_recovery_date (recovery_year, recovery_month, recovery_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
COMMENT='Tracks player injuries with severity levels and recovery tracking';

-- Add injury_ID to id_sequences if not exists
INSERT IGNORE INTO id_sequences (name, next_val) VALUES ('injury_ID', 1);
-- Migration: Add clearance_request table for coach to request early player clearance
-- Coaches can request medical staff to clear injured players for specific matches

CREATE TABLE IF NOT EXISTS clearance_request (
    request_ID VARCHAR(20) PRIMARY KEY,
    
    -- Who is requesting
    coach_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    
    -- Which player and for which match
    player_ID VARCHAR(20) NOT NULL,
    match_ID VARCHAR(20) NOT NULL,
    
    -- Related injury (optional, for reference)
    injury_ID VARCHAR(20) NULL,
    
    -- Request details
    reason TEXT COMMENT 'Why the coach wants this player cleared',
    
    -- Request date
    request_day INT NOT NULL,
    request_month INT NOT NULL,
    request_year INT NOT NULL,
    
    -- Status: pending, approved, denied, auto_denied (expired)
    status ENUM('pending', 'approved', 'denied', 'auto_denied') DEFAULT 'pending',
    
    -- Response from medical staff
    medical_staff_ID VARCHAR(20) NULL COMMENT 'Medical staff who processed the request',
    response_notes TEXT COMMENT 'Notes from medical staff',
    response_day INT NULL,
    response_month INT NULL,
    response_year INT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (coach_ID) REFERENCES coach(coach_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (injury_ID) REFERENCES injury(injury_ID) ON DELETE SET NULL,
    FOREIGN KEY (medical_staff_ID) REFERENCES medical_staff(medical_staff_ID) ON DELETE SET NULL,
    
    -- One request per player per match
    UNIQUE KEY unique_player_match (player_ID, match_ID),
    
    INDEX idx_team_status (team_ID, status),
    INDEX idx_match (match_ID),
    INDEX idx_status_date (status, request_year, request_month, request_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Add sequence for clearance request IDs
INSERT IGNORE INTO id_sequences (name, next_val) VALUES ('clearance_request_ID', 1);
