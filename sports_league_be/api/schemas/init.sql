-- 1) Base user table
CREATE TABLE IF NOT EXISTS user (
    user_ID VARCHAR(8),
    user_name VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    PRIMARY KEY (user_ID)
);

-- 2) League – independent
CREATE TABLE IF NOT EXISTS league (
    leagueID VARCHAR(8),
    level INT NOT NULL,
    week INT DEFAULT 0 NOT NULL,
    season VARCHAR(10) NOT NULL,
    day INT NOT NULL,
    start_day INT NOT NULL,
    start_month INT NOT NULL,
    start_year INT NOT NULL,
    PRIMARY KEY (leagueID),
    CHECK (level > 0),
    CHECK (week >= 0),
    CHECK (start_day > 0 AND start_day <= 31),
    CHECK (start_month > 0 AND start_month <= 12),
    CHECK (start_year > 2000)
);

-- 3) Stadium – needed by team and match
CREATE TABLE IF NOT EXISTS stadium (
    stadium_ID VARCHAR(8),
    city VARCHAR(100) NOT NULL,
    capacity INT NOT NULL,
    PRIMARY KEY (stadium_ID),
    CHECK (capacity > 0)
);

-- 4) Training – independent
CREATE TABLE IF NOT EXISTS training (
    training_ID VARCHAR(8),
    type VARCHAR(50) NOT NULL,
    day INT NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    week INT NOT NULL,
    season VARCHAR(10) NOT NULL,
    PRIMARY KEY (training_ID),
    CHECK (day > 0 AND day <= 31),
    CHECK (month > 0 AND month <= 12),
    CHECK (year > 1900),
    CHECK (week >= 0)
);

-- 5) Statistic – independent
CREATE TABLE IF NOT EXISTS statistic (
    statistic_ID VARCHAR(8),
    goal INT DEFAULT 0 NOT NULL,
    assist INT DEFAULT 0 NOT NULL,
    pass INT DEFAULT 0 NOT NULL,
    corner INT DEFAULT 0 NOT NULL,
    throw_in INT DEFAULT 0 NOT NULL,
    PRIMARY KEY (statistic_ID),
    CHECK (goal >= 0),
    CHECK (assist >= 0),
    CHECK (pass >= 0),
    CHECK (corner >= 0),
    CHECK (throw_in >= 0)
);

-- 6) Admin – depends on user
CREATE TABLE IF NOT EXISTS admin (
    user_ID VARCHAR(8),
    email VARCHAR(100) UNIQUE NOT NULL,
    phone_number VARCHAR(15),
    PRIMARY KEY (user_ID),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID)
);

-- 7) Coach – depends on user
CREATE TABLE IF NOT EXISTS coach (
    user_ID VARCHAR(8),
    prefferred_formation VARCHAR(20),
    winRate DECIMAL(5, 2) DEFAULT 0.00 NOT NULL,
    PRIMARY KEY (user_ID),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID),
    CHECK (winRate >= 0.00 AND winRate <= 100.00)
);

-- 8) Referee – depends on user
CREATE TABLE IF NOT EXISTS referee (
    user_ID VARCHAR(8),
    licence_no VARCHAR(50) UNIQUE NOT NULL,
    managed_matches INT DEFAULT 0 NOT NULL,
    years_of_experience INT NOT NULL,
    PRIMARY KEY (user_ID),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID),
    CHECK (managed_matches >= 0),
    CHECK (years_of_experience >= 0)
);

-- 9) Player – depends on user
CREATE TABLE IF NOT EXISTS player (
    user_ID VARCHAR(8),
    position VARCHAR(30) NOT NULL,
    canPlay BOOLEAN DEFAULT TRUE NOT NULL,
    height INT,
    weight INT,
    age INT NOT NULL,
    nationality VARCHAR(50) NOT NULL,
    wage DECIMAL(10, 2),
    contract_date DATE,
    -- Can be NULL
    contract_end_date DATE,
    -- Can be NULL
    PRIMARY KEY (user_ID),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID),
    CHECK (height > 0),
    CHECK (weight > 0),
    CHECK (age >= 0),
    CHECK (wage >= 0.00),
    CHECK (
        (contract_date IS NULL AND contract_end_date IS NULL)
        OR (
            contract_date IS NOT NULL
            AND contract_end_date IS NOT NULL
            AND contract_end_date > contract_date
        )
    )
);

-- 10) Team – depends on league, stadium, coach
CREATE TABLE IF NOT EXISTS team (
    team_ID VARCHAR(8),
    name VARCHAR(100) UNIQUE NOT NULL,
    league_point INT DEFAULT 0 NOT NULL,
    budget DECIMAL(12, 2) DEFAULT 0.00 NOT NULL,
    leagueID VARCHAR(8) NOT NULL,
    stadium_ID VARCHAR(8) UNIQUE,
    -- Can be NULL
    coach_ID VARCHAR(8) UNIQUE,
    -- Can be NULL
    PRIMARY KEY (team_ID),
    FOREIGN KEY (leagueID) REFERENCES league (leagueID) ON DELETE RESTRICT,
    FOREIGN KEY (stadium_ID) REFERENCES stadium (stadium_ID) ON DELETE SET NULL,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE SET NULL,
    -- If coach is deleted, team just loses its coach
    CHECK (league_point >= 0),
    CHECK (budget >= 0.00)
);

-- 11) Medical staff – depends on user and team
CREATE TABLE IF NOT EXISTS medical_staff (
    user_ID VARCHAR(8),
    year_of_experience INT NOT NULL,
    team_ID VARCHAR(8) UNIQUE,
    PRIMARY KEY (user_ID),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID),
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE SET NULL,
    -- Staff is not deleted if team is
    CHECK (year_of_experience >= 0)
);

-- 12) Match – depends on league, team, stadium
CREATE TABLE IF NOT EXISTS `match` (
    match_id VARCHAR(8),
    host_team_score INT DEFAULT 0 NOT NULL,
    away_team_score INT DEFAULT 0 NOT NULL,
    day INT NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    week INT NOT NULL,
    season VARCHAR(10) NOT NULL,
    leagueID VARCHAR(8) NOT NULL,
    host_team_ID VARCHAR(8) NOT NULL,
    away_team_ID VARCHAR(8) NOT NULL,
    PRIMARY KEY (match_id),
    FOREIGN KEY (leagueID) REFERENCES league (leagueID),
    FOREIGN KEY (host_team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    -- A team with matches cannot be deleted
    FOREIGN KEY (away_team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    -- A team with matches cannot be deleted
    CHECK (host_team_score >= 0),
    CHECK (away_team_score >= 0),
    CHECK (host_team_ID <> away_team_ID),
    CHECK (day > 0 AND day <= 31),
    CHECK (month > 0 AND month <= 12),
    CHECK (year > 2000),
    CHECK (week >= 0)
);

-- 13) Player report – depends on admin
CREATE TABLE IF NOT EXISTS player_report (
    report_ID VARCHAR(8),
    description TEXT NOT NULL,
    admin_ID VARCHAR(8) NOT NULL,
    PRIMARY KEY (report_ID),
    FOREIGN KEY (admin_ID) REFERENCES admin (user_ID) ON DELETE RESTRICT
    -- An admin cannot be deleted if they have reports
);

-- 14) Direct – depends on match and referee
CREATE TABLE IF NOT EXISTS direct (
    match_id VARCHAR(8),
    referee_ID VARCHAR(8) NOT NULL,
    PRIMARY KEY (match_id),
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE CASCADE,
    FOREIGN KEY (referee_ID) REFERENCES referee (user_ID) ON DELETE RESTRICT
    -- A referee cannot be deleted if they have matches
);

-- 15) Player in team – depends on player and team
CREATE TABLE IF NOT EXISTS player_in_team (
    player_ID VARCHAR(8),
    team_ID VARCHAR(8) NOT NULL,
    jersey_number INT NOT NULL,
    PRIMARY KEY (player_ID),
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team (team_ID) ON DELETE RESTRICT,
    -- A team with players cannot be deleted
    UNIQUE (team_ID, jersey_number),
    CHECK (jersey_number >= 0)
);

-- 16) Transfer offer – depends on player and coach
CREATE TABLE IF NOT EXISTS transfer_offer (
    offer_ID VARCHAR(8),
    player_ID VARCHAR(8) NOT NULL,
    coach_ID VARCHAR(8) NOT NULL,
    fee DECIMAL(12, 2) NOT NULL,
    contract_date DATE NOT NULL,
    offered_contract_end_date DATE NOT NULL,
    PRIMARY KEY (offer_ID),
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (coach_ID) REFERENCES coach (user_ID) ON DELETE CASCADE,
    CHECK (fee >= 0.00),
    CHECK (offered_contract_end_date > contract_date)
);

-- 17) Injury history – depends on player and match
CREATE TABLE IF NOT EXISTS injury_history (
    user_ID VARCHAR(8),
    injury_ID INT,
    severity VARCHAR(50) NOT NULL,
    recovery_time INT NOT NULL,
    injury_start_date DATE NOT NULL,
    match_id VARCHAR(8),
    -- Can be NULL
    PRIMARY KEY (user_ID, injury_ID),
    FOREIGN KEY (user_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE SET NULL,
    -- Keep injury record if match is deleted
    CHECK (recovery_time >= 0)
);

-- 18) Match roster player – depends on match, player_in_team, statistic, player_report
CREATE TABLE IF NOT EXISTS match_roster_player (
    match_id VARCHAR(8),
    player_ID VARCHAR(8),
    statistic_ID VARCHAR(8) UNIQUE,
    -- Can be NULL
    report_ID VARCHAR(8) UNIQUE,
    -- Can be NULL
    PRIMARY KEY (match_id, player_ID),
    FOREIGN KEY (match_id) REFERENCES `match` (match_id) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player_in_team (player_ID) ON DELETE CASCADE,
    FOREIGN KEY (statistic_ID) REFERENCES statistic (statistic_ID) ON DELETE SET NULL,
    FOREIGN KEY (report_ID) REFERENCES player_report (report_ID) ON DELETE SET NULL
    -- If report is deleted, don't delete the roster entry
);

-- 19) Player card history – depends on player and direct
CREATE TABLE IF NOT EXISTS player_card_history (
    card_ID VARCHAR(8),
    player_ID VARCHAR(8) NOT NULL,
    match_id VARCHAR(8) NOT NULL,
    card_type VARCHAR(10) NOT NULL,
    -- e.g., 'Yellow', 'Red'
    PRIMARY KEY (card_ID),
    FOREIGN KEY (player_ID) REFERENCES player (user_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_id) REFERENCES direct (match_id) ON DELETE CASCADE,
    CHECK (card_type IN ('Yellow', 'Red', 'Yellow-Red'))
);

-- 20) Training roster – depends on player_in_team and training
CREATE TABLE IF NOT EXISTS training_roster (
    player_ID VARCHAR(8),
    training_ID VARCHAR(8),
    attended BOOLEAN DEFAULT FALSE NOT NULL,
    PRIMARY KEY (player_ID, training_ID),
    FOREIGN KEY (player_ID) REFERENCES player_in_team (player_ID) ON DELETE CASCADE,
    -- If player leaves team, remove from rosters
    FOREIGN KEY (training_ID) REFERENCES training (training_ID) ON DELETE CASCADE
    -- If training is deleted, roster is deleted
);
