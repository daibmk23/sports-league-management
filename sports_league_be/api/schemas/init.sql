-- Sports League Management Database Schema
-- Designed for: Player, Coach, Medical Staff, Admin, Referee user types

-- ============================================
-- INDEPENDENT TABLES (No Foreign Keys)
-- ============================================

-- 1) Base user table
CREATE TABLE IF NOT EXISTS user (
    user_ID VARCHAR(8) PRIMARY KEY,
    user_name VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role ENUM('player', 'coach', 'medical_staff', 'admin', 'referee') NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2) League - independent base table
CREATE TABLE IF NOT EXISTS league (
    league_ID VARCHAR(8) PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    country VARCHAR(50) NOT NULL,
    season VARCHAR(10) NOT NULL,
    current_week INT DEFAULT 0 NOT NULL,
    current_day INT NOT NULL,
    current_month INT NOT NULL,
    current_year INT NOT NULL,
    -- NOTE: season start/end and transfer flags moved to `season` table
    is_started BOOLEAN DEFAULT FALSE NOT NULL,
    is_finished BOOLEAN DEFAULT FALSE NOT NULL,
    CHECK (current_week >= 0),
    CHECK (start_day > 0 AND start_day <= 31),
    CHECK (start_month > 0 AND start_month <= 12),
    CHECK (start_year > 2000)
);

-- 2a) Season table - seasons belong to leagues and hold start/end dates and transfer flags
CREATE TABLE IF NOT EXISTS season (
    season_ID VARCHAR(12) PRIMARY KEY,
    league_ID VARCHAR(8) NOT NULL,
    season VARCHAR(10) NOT NULL,
    start_day INT NOT NULL,
    start_month INT NOT NULL,
    start_year INT NOT NULL,
    end_day INT,
    end_month INT,
    end_year INT,
    is_transfer_window_open BOOLEAN DEFAULT FALSE NOT NULL,
    is_started BOOLEAN DEFAULT FALSE NOT NULL,
    is_finished BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (league_ID) REFERENCES league (league_ID) ON DELETE CASCADE,
    CHECK (start_day > 0 AND start_day <= 31),
    CHECK (start_month > 0 AND start_month <= 12),
    CHECK (start_year > 2000)
);

-- 2b) App state - global current date for the system (single row expected)
CREATE TABLE IF NOT EXISTS app_state (
    id INT PRIMARY KEY DEFAULT 1,
    current_day INT NOT NULL,
    current_month INT NOT NULL,
    current_year INT NOT NULL
);

-- 3) Stadium - independent
CREATE TABLE IF NOT EXISTS stadium (
    stadium_ID VARCHAR(8) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    capacity INT NOT NULL,
    CHECK (capacity > 0)
);

-- ============================================
-- USER ROLE SPECIFIC TABLES
-- ============================================

-- 4) Admin - Only ONE admin can exist (enforced by application layer)
CREATE TABLE IF NOT EXISTS admin (
    user_ID VARCHAR(8) PRIMARY KEY,
    phone_number VARCHAR(15),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE
);

-- 5) Referee - References league (must select league on signup)
CREATE TABLE IF NOT EXISTS referee (
    user_ID VARCHAR(8) PRIMARY KEY,
    licence_no VARCHAR(50) UNIQUE NOT NULL,
    managed_matches INT DEFAULT 0 NOT NULL,
    years_of_experience INT DEFAULT 0 NOT NULL,
    league_ID VARCHAR(8) NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (league_ID) REFERENCES league (league_ID) ON DELETE RESTRICT,
    CHECK (managed_matches >= 0),
    CHECK (years_of_experience >= 0)
);

-- 6) Team - References league and stadium
CREATE TABLE IF NOT EXISTS team (
    team_ID VARCHAR(8) PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    budget DECIMAL(15, 2) DEFAULT 1000000.00 NOT NULL,
    league_ID VARCHAR(8) NOT NULL,
    stadium_ID VARCHAR(8) UNIQUE,
    FOREIGN KEY (league_ID) REFERENCES league (league_ID) ON DELETE RESTRICT,
    FOREIGN KEY (stadium_ID) REFERENCES stadium (stadium_ID) ON DELETE SET NULL,
    CHECK (budget >= 0.00)
);

-- 7) Coach - Must select team on signup (one coach per team)
CREATE TABLE IF NOT EXISTS coach (
    user_ID VARCHAR(8) PRIMARY KEY,
    preferred_formation VARCHAR(20),
    win_rate DECIMAL(5, 2) DEFAULT 0.00 NOT NULL,
    team_ID VARCHAR(8) UNIQUE NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    CHECK (win_rate >= 0.00 AND win_rate <= 100.00)
);

-- 8) Medical Staff - Must select team on signup (one per team)
CREATE TABLE IF NOT EXISTS medical_staff (
    user_ID VARCHAR(8) PRIMARY KEY,
    years_of_experience INT DEFAULT 0 NOT NULL,
    specialization VARCHAR(100),
    team_ID VARCHAR(8) UNIQUE NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    CHECK (years_of_experience >= 0)
);

-- 9) Player - Does NOT select team on signup (bought via market)
CREATE TABLE IF NOT EXISTS player (
    user_ID VARCHAR(8) PRIMARY KEY,
    position VARCHAR(30) NOT NULL,
    height INT,
    weight INT,
    age INT NOT NULL,
    nationality VARCHAR(50) NOT NULL,
    market_value DECIMAL(15, 2) DEFAULT 100000.00 NOT NULL,
    overall_rating DECIMAL(5, 2) DEFAULT 50.00 NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    CHECK (height IS NULL OR height > 0),
    CHECK (weight IS NULL OR weight > 0),
    CHECK (age >= 16),
    CHECK (market_value >= 0.00),
    CHECK (overall_rating >= 0.00 AND overall_rating <= 100.00)
);

-- ============================================
-- TEAM-PLAYER RELATIONSHIP (Contract based)
-- ============================================

-- 10) Player Contract - Links player to team with contract dates
CREATE TABLE IF NOT EXISTS player_contract (
    contract_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) UNIQUE NOT NULL,
    team_ID VARCHAR(8) NOT NULL,
    jersey_number INT NOT NULL,
    wage DECIMAL(12, 2) NOT NULL,
    contract_start_date DATE NOT NULL,
    contract_end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    UNIQUE (team_ID, jersey_number),
    CHECK (jersey_number >= 1 AND jersey_number <= 99),
    CHECK (wage >= 0.00),
    CHECK (contract_end_date > contract_start_date)
);

-- ============================================
-- TRANSFER MARKET SYSTEM
-- ============================================

-- 11) Market Listing - Players available for purchase
CREATE TABLE IF NOT EXISTS market_listing (
    listing_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) UNIQUE NOT NULL,
    seller_team_ID VARCHAR(8),
    asking_price DECIMAL(15, 2) NOT NULL,
    listed_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (seller_team_ID) REFERENCES team (team_ID) ON DELETE SET NULL,
    CHECK (asking_price >= 0.00)
);

-- 12) Transfer Offer - Offers made by coaches to buy players
CREATE TABLE IF NOT EXISTS transfer_offer (
    offer_ID VARCHAR(8) PRIMARY KEY,
    listing_ID VARCHAR(8) NOT NULL,
    buyer_coach_ID VARCHAR(8) NOT NULL,
    offered_price DECIMAL(15, 2) NOT NULL,
    offered_wage DECIMAL(12, 2) NOT NULL,
    offered_contract_end_date DATE NOT NULL,
    status ENUM('pending', 'accepted', 'rejected', 'cancelled') DEFAULT 'pending' NOT NULL,
    offer_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_ID) REFERENCES market_listing (listing_ID) ON DELETE CASCADE,
    FOREIGN KEY (buyer_coach_ID) REFERENCES coach (user_ID) ON DELETE CASCADE,
    CHECK (offered_price >= 0.00),
    CHECK (offered_wage >= 0.00)
);

-- ============================================
-- MATCH SYSTEM
-- ============================================

-- 13) Match - Game between two teams
CREATE TABLE IF NOT EXISTS `match` (
    match_ID VARCHAR(8) PRIMARY KEY,
    league_ID VARCHAR(8) NOT NULL,
    home_team_ID VARCHAR(8) NOT NULL,
    away_team_ID VARCHAR(8) NOT NULL,
    referee_ID VARCHAR(8),
    stadium_ID VARCHAR(8),
    match_day INT NOT NULL,
    match_month INT NOT NULL,
    match_year INT NOT NULL,
    match_week INT NOT NULL,
    home_score INT DEFAULT 0 NOT NULL,
    away_score INT DEFAULT 0 NOT NULL,
    status ENUM('scheduled', 'lineup_pending', 'ready', 'in_progress', 'completed') DEFAULT 'scheduled' NOT NULL,
    home_lineup_submitted BOOLEAN DEFAULT FALSE NOT NULL,
    away_lineup_submitted BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (league_ID) REFERENCES league (league_ID) ON DELETE RESTRICT,
    FOREIGN KEY (home_team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    FOREIGN KEY (away_team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    FOREIGN KEY (referee_ID) REFERENCES referee (user_ID) ON DELETE SET NULL,
    FOREIGN KEY (stadium_ID) REFERENCES stadium (stadium_ID) ON DELETE SET NULL,
    CHECK (home_team_ID <> away_team_ID),
    CHECK (home_score >= 0),
    CHECK (away_score >= 0),
    CHECK (match_day > 0 AND match_day <= 31),
    CHECK (match_month > 0 AND match_month <= 12),
    CHECK (match_year > 2000),
    CHECK (match_week >= 1)
);

-- 14) Match Roster - Players selected for a match (6 players per team)
CREATE TABLE IF NOT EXISTS match_roster (
    roster_ID VARCHAR(8) PRIMARY KEY,
    match_ID VARCHAR(8) NOT NULL,
    player_ID VARCHAR(8) NOT NULL,
    team_ID VARCHAR(8) NOT NULL,
    is_starting BOOLEAN DEFAULT TRUE NOT NULL,
    is_substitute BOOLEAN DEFAULT FALSE NOT NULL,
    minute_in INT,
    minute_out INT,
    FOREIGN KEY (match_ID) REFERENCES `match` (match_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE,
    UNIQUE (match_ID, player_ID),
    CHECK (minute_in IS NULL OR (minute_in >= 0 AND minute_in <= 90)),
    CHECK (minute_out IS NULL OR (minute_out >= 0 AND minute_out <= 90))
);

-- ============================================
-- MATCH EVENTS (All events with minute tracking)
-- ============================================

-- 15) Match Event - Base table for all match events
CREATE TABLE IF NOT EXISTS match_event (
    event_ID VARCHAR(8) PRIMARY KEY,
    match_ID VARCHAR(8) NOT NULL,
    player_ID VARCHAR(8) NOT NULL,
    event_type ENUM('goal', 'assist', 'yellow_card', 'red_card', 'injury', 'substitution_in', 'substitution_out', 'save', 'foul') NOT NULL,
    event_minute INT NOT NULL,
    description TEXT,
    created_by_referee_ID VARCHAR(8) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_ID) REFERENCES `match` (match_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (created_by_referee_ID) REFERENCES referee (user_ID) ON DELETE RESTRICT,
    CHECK (event_minute >= 0 AND event_minute <= 120)
);

-- 16) Goal Detail - Additional info for goal events
CREATE TABLE IF NOT EXISTS goal_detail (
    event_ID VARCHAR(8) PRIMARY KEY,
    assist_player_ID VARCHAR(8),
    is_own_goal BOOLEAN DEFAULT FALSE NOT NULL,
    is_penalty BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (event_ID) REFERENCES match_event (event_ID) ON DELETE CASCADE,
    FOREIGN KEY (assist_player_ID) REFERENCES player (user_ID) ON DELETE SET NULL
);

-- 17) Card Detail - For yellow/red cards
CREATE TABLE IF NOT EXISTS card_detail (
    event_ID VARCHAR(8) PRIMARY KEY,
    is_second_yellow BOOLEAN DEFAULT FALSE NOT NULL,
    reason VARCHAR(255),
    FOREIGN KEY (event_ID) REFERENCES match_event (event_ID) ON DELETE CASCADE
);

-- 18) Injury Detail - For injuries during match
CREATE TABLE IF NOT EXISTS injury_detail (
    event_ID VARCHAR(8) PRIMARY KEY,
    severity ENUM('minor', 'moderate', 'severe') NOT NULL,
    recovery_days INT NOT NULL,
    body_part VARCHAR(100),
    FOREIGN KEY (event_ID) REFERENCES match_event (event_ID) ON DELETE CASCADE,
    CHECK (recovery_days > 0)
);

-- ============================================
-- INJURY AND MEDICAL SYSTEM
-- ============================================

-- 19) Player Injury - Active injuries
CREATE TABLE IF NOT EXISTS player_injury (
    injury_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    match_event_ID VARCHAR(8),
    severity ENUM('minor', 'moderate', 'severe') NOT NULL,
    injury_date DATE NOT NULL,
    expected_recovery_date DATE NOT NULL,
    actual_recovery_date DATE,
    body_part VARCHAR(100),
    is_recovered BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_event_ID) REFERENCES match_event (event_ID) ON DELETE SET NULL,
    CHECK (expected_recovery_date >= injury_date)
);

-- 20) Medical Treatment - Medical staff can speed up recovery
CREATE TABLE IF NOT EXISTS medical_treatment (
    treatment_ID VARCHAR(8) PRIMARY KEY,
    injury_ID VARCHAR(8) NOT NULL,
    medical_staff_ID VARCHAR(8) NOT NULL,
    treatment_date DATE NOT NULL,
    days_reduced INT NOT NULL,
    notes TEXT,
    FOREIGN KEY (injury_ID) REFERENCES player_injury (injury_ID) ON DELETE CASCADE,
    FOREIGN KEY (medical_staff_ID) REFERENCES medical_staff (user_ID) ON DELETE RESTRICT,
    CHECK (days_reduced > 0)
);

-- 21) Medical Approval - For injured players to play
CREATE TABLE IF NOT EXISTS medical_approval (
    approval_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    match_ID VARCHAR(8) NOT NULL,
    coach_ID VARCHAR(8) NOT NULL,
    medical_staff_ID VARCHAR(8),
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' NOT NULL,
    notes TEXT,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_ID) REFERENCES `match` (match_ID) ON DELETE CASCADE,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (medical_staff_ID) REFERENCES medical_staff (user_ID) ON DELETE SET NULL,
    UNIQUE (player_ID, match_ID)
);

-- ============================================
-- CARD SUSPENSION TRACKING
-- ============================================

-- 22) Player Card Status - Track accumulated cards per season
CREATE TABLE IF NOT EXISTS player_card_status (
    status_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    league_ID VARCHAR(8) NOT NULL,
    season VARCHAR(10) NOT NULL,
    yellow_cards INT DEFAULT 0 NOT NULL,
    red_cards INT DEFAULT 0 NOT NULL,
    suspension_matches_remaining INT DEFAULT 0 NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (league_ID) REFERENCES league (league_ID) ON DELETE CASCADE,
    UNIQUE (player_ID, league_ID, season),
    CHECK (yellow_cards >= 0),
    CHECK (red_cards >= 0),
    CHECK (suspension_matches_remaining >= 0)
);

-- ============================================
-- TRAINING SYSTEM
-- ============================================

-- 23) Training Session - Scheduled by coach
CREATE TABLE IF NOT EXISTS training_session (
    training_ID VARCHAR(8) PRIMARY KEY,
    team_ID VARCHAR(8) NOT NULL,
    coach_ID VARCHAR(8) NOT NULL,
    training_type VARCHAR(50) NOT NULL,
    training_day INT NOT NULL,
    training_month INT NOT NULL,
    training_year INT NOT NULL,
    duration_minutes INT DEFAULT 90 NOT NULL,
    description TEXT,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE CASCADE,
    CHECK (training_day > 0 AND training_day <= 31),
    CHECK (training_month > 0 AND training_month <= 12),
    CHECK (training_year > 2000),
    CHECK (duration_minutes > 0)
);

-- 24) Training Participation - Player response to training
CREATE TABLE IF NOT EXISTS training_participation (
    participation_ID VARCHAR(8) PRIMARY KEY,
    training_ID VARCHAR(8) NOT NULL,
    player_ID VARCHAR(8) NOT NULL,
    response ENUM('pending', 'attending', 'not_attending') DEFAULT 'pending' NOT NULL,
    attended BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (training_ID) REFERENCES training_session (training_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    UNIQUE (training_ID, player_ID)
);

-- ============================================
-- PLAYER STATISTICS (Season based)
-- ============================================

-- 25) Player Season Stats - Aggregated stats per season
CREATE TABLE IF NOT EXISTS player_season_stats (
    stats_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    league_ID VARCHAR(8) NOT NULL,
    season VARCHAR(10) NOT NULL,
    matches_played INT DEFAULT 0 NOT NULL,
    goals INT DEFAULT 0 NOT NULL,
    assists INT DEFAULT 0 NOT NULL,
    yellow_cards INT DEFAULT 0 NOT NULL,
    red_cards INT DEFAULT 0 NOT NULL,
    minutes_played INT DEFAULT 0 NOT NULL,
    average_rating DECIMAL(4, 2) DEFAULT 0.00 NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (league_ID) REFERENCES league (league_ID) ON DELETE CASCADE,
    UNIQUE (player_ID, league_ID, season),
    CHECK (matches_played >= 0),
    CHECK (goals >= 0),
    CHECK (assists >= 0),
    CHECK (yellow_cards >= 0),
    CHECK (red_cards >= 0),
    CHECK (minutes_played >= 0),
    CHECK (average_rating >= 0.00 AND average_rating <= 10.00)
);

-- ============================================
-- SEASON BUDGET MANAGEMENT
-- ============================================

-- 26) Season Budget - Budget added at end of each season
CREATE TABLE IF NOT EXISTS season_budget (
    budget_ID VARCHAR(8) PRIMARY KEY,
    team_ID VARCHAR(8) NOT NULL,
    season VARCHAR(10) NOT NULL,
    base_budget DECIMAL(15, 2) NOT NULL,
    position_bonus DECIMAL(15, 2) DEFAULT 0.00 NOT NULL,
    total_added DECIMAL(15, 2) NOT NULL,
    added_date DATE NOT NULL,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE,
    UNIQUE (team_ID, season)
);

-- ============================================
-- VIEWS
-- ============================================

-- League Standings View
CREATE OR REPLACE VIEW league_standings AS
SELECT
    t.team_ID,
    t.name AS team_name,
    t.league_ID,
    l.season,
    COUNT(CASE WHEN m.status = 'completed' THEN 1 END) AS matches_played,
    SUM(CASE 
        WHEN m.home_team_ID = t.team_ID AND m.home_score > m.away_score THEN 1
        WHEN m.away_team_ID = t.team_ID AND m.away_score > m.home_score THEN 1
        ELSE 0 
    END) AS wins,
    SUM(CASE 
        WHEN m.status = 'completed' AND m.home_score = m.away_score THEN 1
        ELSE 0 
    END) AS draws,
    SUM(CASE 
        WHEN m.home_team_ID = t.team_ID AND m.home_score < m.away_score THEN 1
        WHEN m.away_team_ID = t.team_ID AND m.away_score < m.home_score THEN 1
        ELSE 0 
    END) AS losses,
    SUM(CASE 
        WHEN m.home_team_ID = t.team_ID THEN m.home_score
        WHEN m.away_team_ID = t.team_ID THEN m.away_score
        ELSE 0 
    END) AS goals_for,
    SUM(CASE 
        WHEN m.home_team_ID = t.team_ID THEN m.away_score
        WHEN m.away_team_ID = t.team_ID THEN m.home_score
        ELSE 0 
    END) AS goals_against,
    (SUM(CASE 
        WHEN m.home_team_ID = t.team_ID THEN m.home_score - m.away_score
        WHEN m.away_team_ID = t.team_ID THEN m.away_score - m.home_score
        ELSE 0 
    END)) AS goal_difference,
    (SUM(CASE 
        WHEN m.home_team_ID = t.team_ID AND m.home_score > m.away_score THEN 3
        WHEN m.away_team_ID = t.team_ID AND m.away_score > m.home_score THEN 3
        WHEN m.status = 'completed' AND m.home_score = m.away_score THEN 1
        ELSE 0 
    END)) AS points
FROM team t
JOIN league l ON t.league_ID = l.league_ID
LEFT JOIN `match` m ON (m.home_team_ID = t.team_ID OR m.away_team_ID = t.team_ID)
    AND m.league_ID = l.league_ID
GROUP BY t.team_ID, t.name, t.league_ID, l.season
ORDER BY points DESC, goal_difference DESC, goals_for DESC;

-- Top Scorers View
CREATE OR REPLACE VIEW top_scorers AS
SELECT
    p.user_ID AS player_ID,
    u.user_name,
    pc.team_ID,
    t.name AS team_name,
    pss.league_ID,
    pss.season,
    pss.goals,
    pss.assists,
    pss.matches_played
FROM player_season_stats pss
JOIN player p ON pss.player_ID = p.user_ID
JOIN user u ON p.user_ID = u.user_ID
LEFT JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
LEFT JOIN team t ON pc.team_ID = t.team_ID
ORDER BY pss.goals DESC, pss.assists DESC;

-- Injured Players View
CREATE OR REPLACE VIEW injured_players AS
SELECT
    p.user_ID AS player_ID,
    u.user_name,
    pc.team_ID,
    t.name AS team_name,
    pi.severity,
    pi.injury_date,
    pi.expected_recovery_date,
    pi.body_part,
    DATEDIFF(pi.expected_recovery_date, CURDATE()) AS days_until_recovery
FROM player_injury pi
JOIN player p ON pi.player_ID = p.user_ID
JOIN user u ON p.user_ID = u.user_ID
LEFT JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
LEFT JOIN team t ON pc.team_ID = t.team_ID
WHERE pi.is_recovered = FALSE
ORDER BY pi.expected_recovery_date;

-- Suspended Players View
CREATE OR REPLACE VIEW suspended_players AS
SELECT
    p.user_ID AS player_ID,
    u.user_name,
    pc.team_ID,
    t.name AS team_name,
    pcs.league_ID,
    pcs.season,
    pcs.yellow_cards,
    pcs.red_cards,
    pcs.suspension_matches_remaining
FROM player_card_status pcs
JOIN player p ON pcs.player_ID = p.user_ID
JOIN user u ON p.user_ID = u.user_ID
LEFT JOIN player_contract pc ON p.user_ID = pc.player_ID AND pc.is_active = TRUE
LEFT JOIN team t ON pc.team_ID = t.team_ID
WHERE pcs.suspension_matches_remaining > 0
ORDER BY pcs.suspension_matches_remaining DESC;

-- Free Agents View (Players without active contract)
CREATE OR REPLACE VIEW free_agents AS
SELECT
    p.user_ID AS player_ID,
    u.user_name,
    p.position,
    p.age,
    p.nationality,
    p.market_value,
    p.overall_rating
FROM player p
JOIN user u ON p.user_ID = u.user_ID
WHERE p.user_ID NOT IN (
    SELECT player_ID FROM player_contract WHERE is_active = TRUE
)
AND u.is_deleted = FALSE;

-- Market Listings View
CREATE OR REPLACE VIEW active_market_listings AS
SELECT
    ml.listing_ID,
    ml.player_ID,
    u.user_name AS player_name,
    p.position,
    p.age,
    p.nationality,
    p.overall_rating,
    ml.asking_price,
    ml.seller_team_ID,
    t.name AS seller_team_name,
    ml.listed_date
FROM market_listing ml
JOIN player p ON ml.player_ID = p.user_ID
JOIN user u ON p.user_ID = u.user_ID
LEFT JOIN team t ON ml.seller_team_ID = t.team_ID
WHERE ml.is_active = TRUE
ORDER BY ml.listed_date DESC;

-- Team Squad View
CREATE OR REPLACE VIEW team_squad AS
SELECT
    pc.team_ID,
    t.name AS team_name,
    pc.player_ID,
    u.user_name AS player_name,
    p.position,
    pc.jersey_number,
    pc.wage,
    pc.contract_end_date,
    p.overall_rating,
    CASE 
        WHEN pi.injury_ID IS NOT NULL AND pi.is_recovered = FALSE THEN 'injured'
        WHEN pcs.suspension_matches_remaining > 0 THEN 'suspended'
        ELSE 'available'
    END AS player_status
FROM player_contract pc
JOIN player p ON pc.player_ID = p.user_ID
JOIN user u ON p.user_ID = u.user_ID
JOIN team t ON pc.team_ID = t.team_ID
LEFT JOIN player_injury pi ON p.user_ID = pi.player_ID AND pi.is_recovered = FALSE
LEFT JOIN player_card_status pcs ON p.user_ID = pcs.player_ID 
    AND pcs.league_ID = t.league_ID 
    AND pcs.suspension_matches_remaining > 0
WHERE pc.is_active = TRUE
ORDER BY t.name, pc.jersey_number;