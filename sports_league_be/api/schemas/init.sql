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
-- TRIGGERS FOR AUTOMATIC STATISTICS UPDATE
-- =====================================================

DELIMITER $$

-- Trigger to update match score when match events are inserted/updated
CREATE TRIGGER IF NOT EXISTS update_match_score_on_event
AFTER INSERT ON match_event
FOR EACH ROW
BEGIN
    DECLARE home_goals INT DEFAULT 0;
    DECLARE away_goals INT DEFAULT 0;
    DECLARE home_id VARCHAR(50);
    DECLARE away_id VARCHAR(50);
    
    -- Get home and away team IDs
    SELECT home_team_ID, away_team_ID INTO home_id, away_id
    FROM `match` WHERE match_ID = NEW.match_ID;
    
    -- Count goals for home team
    SELECT COUNT(*) INTO home_goals
    FROM match_event me
    JOIN player p ON me.player_ID = p.player_ID
    WHERE me.match_ID = NEW.match_ID 
      AND me.event_type = 'goal'
      AND p.team_ID = home_id;
    
    -- Count goals for away team
    SELECT COUNT(*) INTO away_goals
    FROM match_event me
    JOIN player p ON me.player_ID = p.player_ID
    WHERE me.match_ID = NEW.match_ID 
      AND me.event_type = 'goal'
      AND p.team_ID = away_id;
    
    -- Update match score
    UPDATE `match`
    SET home_score = home_goals, away_score = away_goals
    WHERE match_ID = NEW.match_ID;
END$$

-- Trigger to update match events from statistic_v2 (when referee reports match)
CREATE TRIGGER IF NOT EXISTS sync_events_from_stats
AFTER INSERT ON statistic_v2
FOR EACH ROW
BEGIN
    -- Insert goal events
    IF NEW.goals > 0 THEN
        INSERT INTO match_event (event_ID, match_ID, player_ID, event_type, event_minute, description)
        SELECT 
            CONCAT('EVT_', UUID()),
            NEW.match_ID,
            NEW.player_ID,
            'goal',
            FLOOR(RAND() * 90) + 1,
            'Goal scored'
        FROM (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) numbers
        WHERE numbers.1 <= NEW.goals;
    END IF;
    
    -- Insert yellow card event
    IF NEW.yellow_card > 0 THEN
        INSERT INTO match_event (event_ID, match_ID, player_ID, event_type, event_minute, description)
        VALUES (
            CONCAT('EVT_', UUID()),
            NEW.match_ID,
            NEW.player_ID,
            'yellow_card',
            FLOOR(RAND() * 90) + 1,
            'Yellow card'
        );
    END IF;
    
    -- Insert red card event
    IF NEW.red_card > 0 THEN
        INSERT INTO match_event (event_ID, match_ID, player_ID, event_type, event_minute, description)
        VALUES (
            CONCAT('EVT_', UUID()),
            NEW.match_ID,
            NEW.player_ID,
            'red_card',
            FLOOR(RAND() * 90) + 1,
            'Red card'
        );
    END IF;
END$$

DELIMITER ;