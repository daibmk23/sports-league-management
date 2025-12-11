-- =============================================================================
-- SPORTS LEAGUE MANAGEMENT SYSTEM - DATABASE SCHEMA v2
-- =============================================================================
-- Execution order: Tables (dependency order) → Views → Triggers
-- =============================================================================

-- -----------------------------------------------------------------------------
-- PART 1: BASE TABLES (no FK dependencies)
-- -----------------------------------------------------------------------------

-- 1) Base user table
CREATE TABLE IF NOT EXISTS user (
    user_ID VARCHAR(8) PRIMARY KEY,
    user_name VARCHAR(50) NOT NULL,
    password VARCHAR(100) NOT NULL,
    role ENUM('admin','coach','referee','medical','player') NOT NULL DEFAULT 'player',
    is_deleted BOOLEAN DEFAULT FALSE NOT NULL
);

-- 2) League
CREATE TABLE IF NOT EXISTS league (
    leagueID VARCHAR(8) PRIMARY KEY,
    level INT NOT NULL,
    week INT DEFAULT 0 NOT NULL,
    season VARCHAR(10) NOT NULL,
    day INT NOT NULL,
    start_day INT NOT NULL,
    start_month INT NOT NULL,
    start_year INT NOT NULL,
    CHECK (level > 0),
    CHECK (week >= 0),
    CHECK (start_day > 0 AND start_day <= 31),
    CHECK (start_month > 0 AND start_month <= 12),
    CHECK (start_year > 2000)
);

-- 3) Stadium
CREATE TABLE IF NOT EXISTS stadium (
    stadium_ID VARCHAR(8) PRIMARY KEY,
    city VARCHAR(100) NOT NULL,
    capacity INT NOT NULL,
    CHECK (capacity > 0)
);

-- 4) Training
CREATE TABLE IF NOT EXISTS training (
    training_ID VARCHAR(8) PRIMARY KEY,
    team_ID VARCHAR(8),  -- will add FK after team exists
    type VARCHAR(50) NOT NULL,
    scheduled_date DATE NOT NULL,
    day INT NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    week INT NOT NULL,
    season VARCHAR(10) NOT NULL,
    status ENUM('planned','done','cancelled') DEFAULT 'planned' NOT NULL,
    CHECK (day > 0 AND day <= 31),
    CHECK (month > 0 AND month <= 12),
    CHECK (year > 1900),
    CHECK (week >= 0)
);

-- 5) Statistic (per player per match)
CREATE TABLE IF NOT EXISTS statistic (
    statistic_ID VARCHAR(8) PRIMARY KEY,
    goal INT DEFAULT 0 NOT NULL,
    assist INT DEFAULT 0 NOT NULL,
    pass INT DEFAULT 0 NOT NULL,
    corner INT DEFAULT 0 NOT NULL,
    throw_in INT DEFAULT 0 NOT NULL,
    CHECK (goal >= 0),
    CHECK (assist >= 0),
    CHECK (pass >= 0),
    CHECK (corner >= 0),
    CHECK (throw_in >= 0)
);

-- -----------------------------------------------------------------------------
-- PART 2: USER ROLE TABLES (depend on user)
-- -----------------------------------------------------------------------------

-- 6) Admin (only one allowed - enforced by trigger)
CREATE TABLE IF NOT EXISTS admin (
    user_ID VARCHAR(8) PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone_number VARCHAR(15),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE
);

-- 7) Coach (team_ID added later to avoid circular dependency)
CREATE TABLE IF NOT EXISTS coach (
    user_ID VARCHAR(8) PRIMARY KEY,
    prefferred_formation VARCHAR(20),
    winRate DECIMAL(5, 2) DEFAULT 0.00 NOT NULL,
    team_ID VARCHAR(8) UNIQUE,  -- FK added after team exists
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    CHECK (winRate >= 0.00 AND winRate <= 100.00)
);

-- 8) Referee (must select a league at signup)
CREATE TABLE IF NOT EXISTS referee (
    user_ID VARCHAR(8) PRIMARY KEY,
    licence_no VARCHAR(50) UNIQUE NOT NULL,
    managed_matches INT DEFAULT 0 NOT NULL,
    years_of_experience INT NOT NULL,
    leagueID VARCHAR(8) NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (leagueID) REFERENCES league (leagueID) ON DELETE RESTRICT,
    CHECK (managed_matches >= 0),
    CHECK (years_of_experience >= 0)
);

-- 9) Player (signs up without team, enters market automatically)
CREATE TABLE IF NOT EXISTS player (
    user_ID VARCHAR(8) PRIMARY KEY,
    position VARCHAR(30) NOT NULL,
    canPlay BOOLEAN DEFAULT TRUE NOT NULL,
    height INT,
    weight INT,
    age INT NOT NULL,
    nationality VARCHAR(50) NOT NULL,
    wage DECIMAL(10, 2),
    contract_date DATE,
    contract_end_date DATE,
    market_status ENUM('free','listed','transferred') DEFAULT 'free' NOT NULL,
    listing_price DECIMAL(12, 2) DEFAULT 0.00 NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    CHECK (height IS NULL OR height > 0),
    CHECK (weight IS NULL OR weight > 0),
    CHECK (age >= 0),
    CHECK (wage IS NULL OR wage >= 0.00),
    CHECK (listing_price >= 0.00)
);

-- -----------------------------------------------------------------------------
-- PART 3: TEAM (depends on league, stadium, coach)
-- -----------------------------------------------------------------------------

-- 10) Team
CREATE TABLE IF NOT EXISTS team (
    team_ID VARCHAR(8) PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    league_point INT DEFAULT 0 NOT NULL,
    budget DECIMAL(12, 2) DEFAULT 1000000.00 NOT NULL,
    leagueID VARCHAR(8) NOT NULL,
    stadium_ID VARCHAR(8) UNIQUE,
    coach_ID VARCHAR(8) UNIQUE,
    roster_lock_until DATE,
    FOREIGN KEY (leagueID) REFERENCES league (leagueID) ON DELETE RESTRICT,
    FOREIGN KEY (stadium_ID) REFERENCES stadium (stadium_ID) ON DELETE SET NULL,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE SET NULL,
    CHECK (league_point >= 0),
    CHECK (budget >= 0.00)
);

-- Now add FK from coach to team (bidirectional 1:1)
ALTER TABLE coach ADD CONSTRAINT fk_coach_team 
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE SET NULL;

-- Add FK from training to team
ALTER TABLE training ADD CONSTRAINT fk_training_team 
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE;

-- -----------------------------------------------------------------------------
-- PART 4: MEDICAL STAFF (depends on user, team)
-- -----------------------------------------------------------------------------

-- 11) Medical Staff (must select team at signup, one per team)
CREATE TABLE IF NOT EXISTS medical_staff (
    user_ID VARCHAR(8) PRIMARY KEY,
    year_of_experience INT NOT NULL,
    team_ID VARCHAR(8) UNIQUE NOT NULL,
    FOREIGN KEY (user_ID) REFERENCES user (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    CHECK (year_of_experience >= 0)
);

-- -----------------------------------------------------------------------------
-- PART 5: MATCH (depends on league, team, referee)
-- -----------------------------------------------------------------------------

-- 12) Match
CREATE TABLE IF NOT EXISTS `match` (
    match_id VARCHAR(8) PRIMARY KEY,
    host_team_score INT DEFAULT 0 NOT NULL,
    away_team_score INT DEFAULT 0 NOT NULL,
    status_code TINYINT DEFAULT 0 NOT NULL,
    match_status ENUM('scheduled','roster_pending','ready','played','validated') DEFAULT 'scheduled' NOT NULL,
    round_no INT DEFAULT 0 NOT NULL,
    day INT NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    week INT NOT NULL,
    season VARCHAR(10) NOT NULL,
    leagueID VARCHAR(8) NOT NULL,
    host_team_ID VARCHAR(8) NOT NULL,
    away_team_ID VARCHAR(8) NOT NULL,
    referee_ID VARCHAR(8),
    host_roster_locked BOOLEAN DEFAULT FALSE NOT NULL,
    away_roster_locked BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (leagueID) REFERENCES league (leagueID) ON DELETE RESTRICT,
    FOREIGN KEY (host_team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    FOREIGN KEY (away_team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    FOREIGN KEY (referee_ID) REFERENCES referee (user_ID) ON DELETE SET NULL,
    CHECK (host_team_score >= 0),
    CHECK (away_team_score >= 0),
    CHECK (host_team_ID <> away_team_ID),
    CHECK (day > 0 AND day <= 31),
    CHECK (month > 0 AND month <= 12),
    CHECK (year > 2000),
    CHECK (week >= 0)
);

-- -----------------------------------------------------------------------------
-- PART 6: JUNCTION/DETAIL TABLES
-- -----------------------------------------------------------------------------

-- 13) Player in Team (player joins team via transfer)
CREATE TABLE IF NOT EXISTS player_in_team (
    player_ID VARCHAR(8) PRIMARY KEY,
    team_ID VARCHAR(8) NOT NULL,
    jersey_number INT NOT NULL,
    contract_start DATE,
    contract_end DATE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    UNIQUE (team_ID, jersey_number),
    CHECK (jersey_number >= 0)
);

-- 14) Direct (referee assignment to match - one referee per match)
CREATE TABLE IF NOT EXISTS direct (
    match_id VARCHAR(8) PRIMARY KEY,
    referee_ID VARCHAR(8) NOT NULL,
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE CASCADE,
    FOREIGN KEY (referee_ID) REFERENCES referee (user_ID) ON DELETE RESTRICT
);

-- 15) Player Card History
CREATE TABLE IF NOT EXISTS player_card_history (
    card_ID VARCHAR(16) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    match_id VARCHAR(8) NOT NULL,
    minute INT NOT NULL,
    card_type ENUM('Yellow', 'Red', 'Yellow-Red') NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE CASCADE,
    CHECK (minute >= 0 AND minute <= 120)
);

-- 16) Injury History
CREATE TABLE IF NOT EXISTS injury_history (
    injury_ID INT AUTO_INCREMENT,
    user_ID VARCHAR(8) NOT NULL,
    severity ENUM('minor','medium','serious') NOT NULL,
    recovery_end_date DATE NOT NULL,
    injury_start_date DATE NOT NULL,
    match_id VARCHAR(8),
    minute INT,
    PRIMARY KEY (injury_ID),
    FOREIGN KEY (user_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE SET NULL,
    CHECK (minute IS NULL OR (minute >= 0 AND minute <= 120))
);

-- 17) Player Report (by admin)
CREATE TABLE IF NOT EXISTS player_report (
    report_ID VARCHAR(8) PRIMARY KEY,
    description TEXT NOT NULL,
    admin_ID VARCHAR(8) NOT NULL,
    FOREIGN KEY (admin_ID) REFERENCES admin (user_ID) ON DELETE RESTRICT
);

-- 18) Match Roster Player (6 players per team per match)
CREATE TABLE IF NOT EXISTS match_roster_player (
    match_id VARCHAR(8),
    player_ID VARCHAR(8),
    team_ID VARCHAR(8) NOT NULL,
    slot_no INT NOT NULL,
    is_substitute BOOLEAN DEFAULT FALSE NOT NULL,
    statistic_ID VARCHAR(8) UNIQUE,
    report_ID VARCHAR(8) UNIQUE,
    PRIMARY KEY (match_id, player_ID),
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE,
    FOREIGN KEY (statistic_ID) REFERENCES statistic (statistic_ID) ON DELETE SET NULL,
    FOREIGN KEY (report_ID) REFERENCES player_report (report_ID) ON DELETE SET NULL,
    UNIQUE (match_id, team_ID, slot_no),
    CHECK (slot_no >= 1 AND slot_no <= 6)
);

-- 19) Match Event (minute-by-minute incidents)
CREATE TABLE IF NOT EXISTS match_event (
    event_id VARCHAR(12) PRIMARY KEY,
    match_id VARCHAR(8) NOT NULL,
    team_ID VARCHAR(8) NOT NULL,
    player_ID VARCHAR(8),
    assist_player_ID VARCHAR(8),
    minute INT NOT NULL,
    event_type ENUM('goal','assist','yellow','yellow_red','red','injury','sub_out','sub_in','foul') NOT NULL,
    severity ENUM('minor','medium','serious'),
    recovery_days INT,
    note VARCHAR(255),
    entered_by_referee VARCHAR(8),
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE SET NULL,
    FOREIGN KEY (assist_player_ID) REFERENCES player (user_ID) ON DELETE SET NULL,
    CHECK (minute >= 0 AND minute <= 120)
);

-- 20) Transfer Offer
CREATE TABLE IF NOT EXISTS transfer_offer (
    offer_ID VARCHAR(8) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    coach_ID VARCHAR(8) NOT NULL,
    fee DECIMAL(12, 2) NOT NULL,
    contract_date DATE NOT NULL,
    offered_contract_end_date DATE NOT NULL,
    status ENUM('pending','accepted','rejected','expired') DEFAULT 'pending' NOT NULL,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE CASCADE,
    CHECK (fee >= 0.00),
    CHECK (offered_contract_end_date > contract_date)
);

-- 21) Player Market Listing
CREATE TABLE IF NOT EXISTS player_market_listing (
    listing_id VARCHAR(12) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL UNIQUE,
    listed_by_team VARCHAR(8),
    price DECIMAL(12, 2) NOT NULL,
    status ENUM('listed','sold','withdrawn') DEFAULT 'listed' NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (listed_by_team) REFERENCES team (team_ID) ON DELETE SET NULL
);

-- 22) Transfer Transaction
CREATE TABLE IF NOT EXISTS transfer_transaction (
    transfer_id VARCHAR(12) PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    from_team VARCHAR(8),
    to_team VARCHAR(8) NOT NULL,
    price DECIMAL(12, 2) NOT NULL,
    status ENUM('initiated','completed','cancelled') DEFAULT 'initiated' NOT NULL,
    contract_start DATE,
    contract_end DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (from_team) REFERENCES team (team_ID) ON DELETE SET NULL,
    FOREIGN KEY (to_team) REFERENCES team (team_ID) ON DELETE CASCADE
);

-- 23) Team Budget Ledger
CREATE TABLE IF NOT EXISTS team_budget_ledger (
    ledger_id VARCHAR(12) PRIMARY KEY,
    team_ID VARCHAR(8) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    reason ENUM('season_grant','transfer_in','transfer_out','wage_payment','other') NOT NULL,
    ref_id VARCHAR(12),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE CASCADE
);

-- 24) Training Invitation (RSVP)
CREATE TABLE IF NOT EXISTS training_invitation (
    invitation_id VARCHAR(12) PRIMARY KEY,
    training_ID VARCHAR(8) NOT NULL,
    player_ID VARCHAR(8) NOT NULL,
    response ENUM('yes','no','no_response') DEFAULT 'no_response' NOT NULL,
    responded_at DATETIME,
    UNIQUE (training_ID, player_ID),
    FOREIGN KEY (training_ID) REFERENCES training (training_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE
);

-- 25) Training Attendance
CREATE TABLE IF NOT EXISTS training_attendance (
    training_ID VARCHAR(8),
    player_ID VARCHAR(8),
    attended BOOLEAN DEFAULT FALSE NOT NULL,
    PRIMARY KEY (training_ID, player_ID),
    FOREIGN KEY (training_ID) REFERENCES training (training_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE
);

-- 26) Training Roster (legacy compatibility)
CREATE TABLE IF NOT EXISTS training_roster (
    player_ID VARCHAR(8),
    training_ID VARCHAR(8),
    attended BOOLEAN DEFAULT FALSE NOT NULL,
    PRIMARY KEY (player_ID, training_ID),
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (training_ID) REFERENCES training (training_ID) ON DELETE CASCADE
);

-- 27) Season Calendar
CREATE TABLE IF NOT EXISTS season_calendar (
    leagueID VARCHAR(8) PRIMARY KEY,
    current_day DATE NOT NULL,
    transfer_window_start DATE,
    transfer_window_end DATE,
    league_started BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (leagueID) REFERENCES league (leagueID) ON DELETE CASCADE
);

-- 28) Medical Approval (coach requests approval for injured player)
CREATE TABLE IF NOT EXISTS medical_approval (
    approval_ID INT AUTO_INCREMENT PRIMARY KEY,
    player_ID VARCHAR(8) NOT NULL,
    injury_ID INT NOT NULL,
    match_id VARCHAR(8),
    coach_ID VARCHAR(8),
    staff_ID VARCHAR(8),
    approved BOOLEAN DEFAULT FALSE,
    note VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE SET NULL,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE SET NULL,
    FOREIGN KEY (staff_ID) REFERENCES medical_staff (user_ID) ON DELETE SET NULL
);

-- -----------------------------------------------------------------------------
-- PART 7: VIEWS
-- -----------------------------------------------------------------------------

-- League Standings View
CREATE OR REPLACE VIEW league_standing_view AS
SELECT
    t.team_ID,
    t.name AS team_name,
    t.leagueID,
    m.season,
    COUNT(DISTINCT m.match_id) AS played,
    SUM(CASE 
        WHEN m.host_team_ID = t.team_ID AND m.host_team_score > m.away_team_score THEN 1
        WHEN m.away_team_ID = t.team_ID AND m.away_team_score > m.host_team_score THEN 1
        ELSE 0 
    END) AS wins,
    SUM(CASE WHEN m.host_team_score = m.away_team_score THEN 1 ELSE 0 END) AS draws,
    SUM(CASE 
        WHEN m.host_team_ID = t.team_ID AND m.host_team_score < m.away_team_score THEN 1
        WHEN m.away_team_ID = t.team_ID AND m.away_team_score < m.host_team_score THEN 1
        ELSE 0 
    END) AS losses,
    SUM(CASE WHEN m.host_team_ID = t.team_ID THEN m.host_team_score ELSE m.away_team_score END) AS goals_for,
    SUM(CASE WHEN m.host_team_ID = t.team_ID THEN m.away_team_score ELSE m.host_team_score END) AS goals_against,
    SUM(CASE 
        WHEN m.host_team_ID = t.team_ID AND m.host_team_score > m.away_team_score THEN 3
        WHEN m.away_team_ID = t.team_ID AND m.away_team_score > m.host_team_score THEN 3
        WHEN m.host_team_score = m.away_team_score THEN 1
        ELSE 0 
    END) AS points
FROM team t
LEFT JOIN `match` m ON (m.host_team_ID = t.team_ID OR m.away_team_ID = t.team_ID) 
    AND m.match_status IN ('played', 'validated')
GROUP BY t.team_ID, t.name, t.leagueID, m.season;

-- Player Stats View
CREATE OR REPLACE VIEW player_stats_view AS
SELECT
    p.user_ID AS player_id,
    u.user_name AS player_name,
    t.name AS team_name,
    pit.team_ID,
    COALESCE(SUM(s.goal), 0) AS total_goals,
    COALESCE(SUM(s.assist), 0) AS total_assists,
    COALESCE(SUM(s.pass), 0) AS total_passes,
    COUNT(DISTINCT mrp.match_id) AS appearances,
    (SELECT COUNT(*) FROM player_card_history pch WHERE pch.player_ID = p.user_ID AND pch.card_type = 'Yellow') AS yellow_cards,
    (SELECT COUNT(*) FROM player_card_history pch WHERE pch.player_ID = p.user_ID AND pch.card_type IN ('Red', 'Yellow-Red')) AS red_cards
FROM player p
JOIN user u ON u.user_ID = p.user_ID
LEFT JOIN player_in_team pit ON pit.player_ID = p.user_ID
LEFT JOIN team t ON t.team_ID = pit.team_ID
LEFT JOIN match_roster_player mrp ON mrp.player_ID = p.user_ID
LEFT JOIN statistic s ON s.statistic_ID = mrp.statistic_ID
GROUP BY p.user_ID, u.user_name, t.name, pit.team_ID;

-- -----------------------------------------------------------------------------
-- PART 8: TRIGGERS
-- -----------------------------------------------------------------------------

-- Single admin constraint
DELIMITER //
CREATE TRIGGER trg_single_admin BEFORE INSERT ON admin
FOR EACH ROW
BEGIN
    IF (SELECT COUNT(*) FROM admin) >= 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only one admin user is allowed';
    END IF;
END//
DELIMITER ;

-- Auto-add player to market on signup
DELIMITER //
CREATE TRIGGER trg_player_to_market AFTER INSERT ON player
FOR EACH ROW
BEGIN
    INSERT INTO player_market_listing (listing_id, player_ID, listed_by_team, price, status)
    VALUES (CONCAT('L', SUBSTRING(NEW.user_ID, 2)), NEW.user_ID, NULL, NEW.listing_price, 'listed');
END//
DELIMITER ;

-- Budget ledger auto-applies to team budget
DELIMITER //
CREATE TRIGGER trg_budget_apply AFTER INSERT ON team_budget_ledger
FOR EACH ROW
BEGIN
    UPDATE team SET budget = budget + NEW.amount WHERE team_ID = NEW.team_ID;
END//
DELIMITER ;

-- Red card suspends player (canPlay = FALSE)
DELIMITER //
CREATE TRIGGER trg_red_card_suspend AFTER INSERT ON player_card_history
FOR EACH ROW
BEGIN
    IF NEW.card_type IN ('Red', 'Yellow-Red') THEN
        UPDATE player SET canPlay = FALSE WHERE user_ID = NEW.player_ID;
    END IF;
END//
DELIMITER ;

-- Roster cap: max 6 players per team per match
DELIMITER //
CREATE TRIGGER trg_roster_cap BEFORE INSERT ON match_roster_player
FOR EACH ROW
BEGIN
    DECLARE roster_count INT DEFAULT 0;
    SELECT COUNT(*) INTO roster_count
    FROM match_roster_player
    WHERE match_id = NEW.match_id AND team_ID = NEW.team_ID;
    IF roster_count >= 6 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Roster limit exceeded (max 6 players per team)';
    END IF;
END//
DELIMITER ;

-- Prevent referee double-booking on same day in same league
DELIMITER //
CREATE TRIGGER trg_ref_double_book BEFORE INSERT ON direct
FOR EACH ROW
BEGIN
    DECLARE clash INT DEFAULT 0;
    SELECT COUNT(*) INTO clash
    FROM direct d
    JOIN `match` m1 ON m1.match_id = d.match_id
    JOIN `match` m2 ON m2.match_id = NEW.match_id
    WHERE d.referee_ID = NEW.referee_ID
      AND m1.day = m2.day AND m1.month = m2.month AND m1.year = m2.year
      AND m1.leagueID = m2.leagueID;
    IF clash > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Referee already assigned for that league day';
    END IF;
END//
DELIMITER ;

-- Match event goal/assist updates statistic
DELIMITER //
CREATE TRIGGER trg_event_update_stats AFTER INSERT ON match_event
FOR EACH ROW
BEGIN
    DECLARE stat_id VARCHAR(8);
    -- Get player's statistic_ID for this match
    SELECT statistic_ID INTO stat_id 
    FROM match_roster_player 
    WHERE match_id = NEW.match_id AND player_ID = NEW.player_ID
    LIMIT 1;
    
    IF stat_id IS NOT NULL THEN
        IF NEW.event_type = 'goal' THEN
            UPDATE statistic SET goal = goal + 1 WHERE statistic_ID = stat_id;
        ELSEIF NEW.event_type = 'assist' THEN
            UPDATE statistic SET assist = assist + 1 WHERE statistic_ID = stat_id;
        END IF;
    END IF;
    
    -- Handle injury event
    IF NEW.event_type = 'injury' AND NEW.player_ID IS NOT NULL THEN
        INSERT INTO injury_history (user_ID, severity, recovery_end_date, injury_start_date, match_id, minute)
        SELECT NEW.player_ID, NEW.severity, 
               DATE_ADD(CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')), INTERVAL COALESCE(NEW.recovery_days, 7) DAY),
               CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')),
               NEW.match_id, NEW.minute
        FROM `match` m WHERE m.match_id = NEW.match_id;
        UPDATE player SET canPlay = FALSE WHERE user_ID = NEW.player_ID;
    END IF;
    
    -- Handle card events
    IF NEW.event_type IN ('yellow', 'yellow_red', 'red') AND NEW.player_ID IS NOT NULL THEN
        INSERT INTO player_card_history (card_ID, player_ID, match_id, minute, card_type)
        VALUES (
            CONCAT('C', UNIX_TIMESTAMP()),
            NEW.player_ID,
            NEW.match_id,
            NEW.minute,
            CASE NEW.event_type 
                WHEN 'yellow' THEN 'Yellow'
                WHEN 'yellow_red' THEN 'Yellow-Red'
                WHEN 'red' THEN 'Red'
            END
        );
    END IF;
END//
DELIMITER ;

-- Contract expiry check (would run via scheduled event or app logic)
-- Players removed from team when contract_end < current_day

-- =============================================================================
-- END OF SCHEMA
-- =============================================================================
