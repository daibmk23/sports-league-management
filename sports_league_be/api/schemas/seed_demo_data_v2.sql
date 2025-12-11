-- =============================================================================
-- SPORTS LEAGUE MANAGEMENT SYSTEM - SEED DATA v2
-- =============================================================================
-- Creates: 1 league, 10 teams, 10 stadiums, 1 admin, 10 coaches, 10 medical staff,
--          5 referees, 120 players, sample matches with events
-- =============================================================================

-- Disable FK checks during seeding
SET FOREIGN_KEY_CHECKS=0;

-- Clear existing data
TRUNCATE TABLE training_attendance;
TRUNCATE TABLE training_invitation;
TRUNCATE TABLE training_roster;
TRUNCATE TABLE match_event;
TRUNCATE TABLE match_roster_player;
TRUNCATE TABLE player_card_history;
TRUNCATE TABLE injury_history;
TRUNCATE TABLE medical_approval;
TRUNCATE TABLE transfer_transaction;
TRUNCATE TABLE player_market_listing;
TRUNCATE TABLE transfer_offer;
TRUNCATE TABLE team_budget_ledger;
TRUNCATE TABLE season_calendar;
TRUNCATE TABLE direct;
TRUNCATE TABLE player_in_team;
TRUNCATE TABLE `match`;
TRUNCATE TABLE training;
TRUNCATE TABLE statistic;
TRUNCATE TABLE player_report;
TRUNCATE TABLE medical_staff;
TRUNCATE TABLE team;
TRUNCATE TABLE referee;
TRUNCATE TABLE coach;
TRUNCATE TABLE player;
TRUNCATE TABLE admin;
TRUNCATE TABLE stadium;
TRUNCATE TABLE league;
TRUNCATE TABLE user;

SET FOREIGN_KEY_CHECKS=1;

-- -----------------------------------------------------------------------------
-- 1) LEAGUE
-- -----------------------------------------------------------------------------
INSERT INTO league (leagueID, level, week, season, day, start_day, start_month, start_year)
VALUES ('L0000001', 1, 0, '2025/26', 1, 1, 9, 2025);

-- Season calendar for the league
INSERT INTO season_calendar (leagueID, current_day, transfer_window_start, transfer_window_end, league_started)
VALUES ('L0000001', '2025-08-15', '2025-08-01', '2025-08-31', FALSE);

-- -----------------------------------------------------------------------------
-- 2) STADIUMS (10)
-- -----------------------------------------------------------------------------
INSERT INTO stadium (stadium_ID, city, capacity) VALUES
('S0000001', 'Istanbul', 50000),
('S0000002', 'Ankara', 45000),
('S0000003', 'Izmir', 40000),
('S0000004', 'Bursa', 35000),
('S0000005', 'Antalya', 32000),
('S0000006', 'Trabzon', 30000),
('S0000007', 'Konya', 28000),
('S0000008', 'Gaziantep', 25000),
('S0000009', 'Adana', 22000),
('S0000010', 'Samsun', 20000);

-- -----------------------------------------------------------------------------
-- 3) USERS - Admin (only 1)
-- -----------------------------------------------------------------------------
INSERT INTO user (user_ID, user_name, password, role, is_deleted) VALUES
('A0000001', 'admin', '123', 'admin', FALSE);

INSERT INTO admin (user_ID, email, phone_number) VALUES
('A0000001', 'admin@league.com', '+905001234567');

-- -----------------------------------------------------------------------------
-- 4) USERS - Coaches (10, one per team)
-- -----------------------------------------------------------------------------
INSERT INTO user (user_ID, user_name, password, role, is_deleted) VALUES
('C0000001', 'coach_1', '123', 'coach', FALSE),
('C0000002', 'coach_2', '123', 'coach', FALSE),
('C0000003', 'coach_3', '123', 'coach', FALSE),
('C0000004', 'coach_4', '123', 'coach', FALSE),
('C0000005', 'coach_5', '123', 'coach', FALSE),
('C0000006', 'coach_6', '123', 'coach', FALSE),
('C0000007', 'coach_7', '123', 'coach', FALSE),
('C0000008', 'coach_8', '123', 'coach', FALSE),
('C0000009', 'coach_9', '123', 'coach', FALSE),
('C0000010', 'coach_10', '123', 'coach', FALSE);

INSERT INTO coach (user_ID, prefferred_formation, winRate, team_ID) VALUES
('C0000001', '4-3-3', 0.00, NULL),
('C0000002', '4-4-2', 0.00, NULL),
('C0000003', '3-5-2', 0.00, NULL),
('C0000004', '4-2-3-1', 0.00, NULL),
('C0000005', '4-3-3', 0.00, NULL),
('C0000006', '4-4-2', 0.00, NULL),
('C0000007', '3-5-2', 0.00, NULL),
('C0000008', '4-2-3-1', 0.00, NULL),
('C0000009', '4-3-3', 0.00, NULL),
('C0000010', '4-4-2', 0.00, NULL);

-- -----------------------------------------------------------------------------
-- 5) TEAMS (10) - with coaches
-- -----------------------------------------------------------------------------
INSERT INTO team (team_ID, name, league_point, budget, leagueID, stadium_ID, coach_ID) VALUES
('T0000001', 'Galatasaray', 0, 5000000.00, 'L0000001', 'S0000001', 'C0000001'),
('T0000002', 'Fenerbahce', 0, 4500000.00, 'L0000001', 'S0000002', 'C0000002'),
('T0000003', 'Besiktas', 0, 4000000.00, 'L0000001', 'S0000003', 'C0000003'),
('T0000004', 'Trabzonspor', 0, 3500000.00, 'L0000001', 'S0000004', 'C0000004'),
('T0000005', 'Basaksehir', 0, 3000000.00, 'L0000001', 'S0000005', 'C0000005'),
('T0000006', 'Konyaspor', 0, 2500000.00, 'L0000001', 'S0000006', 'C0000006'),
('T0000007', 'Antalyaspor', 0, 2500000.00, 'L0000001', 'S0000007', 'C0000007'),
('T0000008', 'Sivasspor', 0, 2000000.00, 'L0000001', 'S0000008', 'C0000008'),
('T0000009', 'Gaziantep FK', 0, 2000000.00, 'L0000001', 'S0000009', 'C0000009'),
('T0000010', 'Adana Demirspor', 0, 1500000.00, 'L0000001', 'S0000010', 'C0000010');

-- Update coaches with their team_ID (bidirectional link)
UPDATE coach SET team_ID = 'T0000001' WHERE user_ID = 'C0000001';
UPDATE coach SET team_ID = 'T0000002' WHERE user_ID = 'C0000002';
UPDATE coach SET team_ID = 'T0000003' WHERE user_ID = 'C0000003';
UPDATE coach SET team_ID = 'T0000004' WHERE user_ID = 'C0000004';
UPDATE coach SET team_ID = 'T0000005' WHERE user_ID = 'C0000005';
UPDATE coach SET team_ID = 'T0000006' WHERE user_ID = 'C0000006';
UPDATE coach SET team_ID = 'T0000007' WHERE user_ID = 'C0000007';
UPDATE coach SET team_ID = 'T0000008' WHERE user_ID = 'C0000008';
UPDATE coach SET team_ID = 'T0000009' WHERE user_ID = 'C0000009';
UPDATE coach SET team_ID = 'T0000010' WHERE user_ID = 'C0000010';

-- -----------------------------------------------------------------------------
-- 6) USERS - Medical Staff (10, one per team)
-- -----------------------------------------------------------------------------
INSERT INTO user (user_ID, user_name, password, role, is_deleted) VALUES
('M0000001', 'med_1', '123', 'medical', FALSE),
('M0000002', 'med_2', '123', 'medical', FALSE),
('M0000003', 'med_3', '123', 'medical', FALSE),
('M0000004', 'med_4', '123', 'medical', FALSE),
('M0000005', 'med_5', '123', 'medical', FALSE),
('M0000006', 'med_6', '123', 'medical', FALSE),
('M0000007', 'med_7', '123', 'medical', FALSE),
('M0000008', 'med_8', '123', 'medical', FALSE),
('M0000009', 'med_9', '123', 'medical', FALSE),
('M0000010', 'med_10', '123', 'medical', FALSE);

INSERT INTO medical_staff (user_ID, year_of_experience, team_ID) VALUES
('M0000001', 10, 'T0000001'),
('M0000002', 8, 'T0000002'),
('M0000003', 12, 'T0000003'),
('M0000004', 6, 'T0000004'),
('M0000005', 9, 'T0000005'),
('M0000006', 7, 'T0000006'),
('M0000007', 5, 'T0000007'),
('M0000008', 11, 'T0000008'),
('M0000009', 4, 'T0000009'),
('M0000010', 8, 'T0000010');

-- -----------------------------------------------------------------------------
-- 7) USERS - Referees (5, all assigned to the league)
-- -----------------------------------------------------------------------------
INSERT INTO user (user_ID, user_name, password, role, is_deleted) VALUES
('R0000001', 'referee_1', '123', 'referee', FALSE),
('R0000002', 'referee_2', '123', 'referee', FALSE),
('R0000003', 'referee_3', '123', 'referee', FALSE),
('R0000004', 'referee_4', '123', 'referee', FALSE),
('R0000005', 'referee_5', '123', 'referee', FALSE);

INSERT INTO referee (user_ID, licence_no, managed_matches, years_of_experience, leagueID) VALUES
('R0000001', 'LIC-00001', 0, 15, 'L0000001'),
('R0000002', 'LIC-00002', 0, 12, 'L0000001'),
('R0000003', 'LIC-00003', 0, 10, 'L0000001'),
('R0000004', 'LIC-00004', 0, 8, 'L0000001'),
('R0000005', 'LIC-00005', 0, 5, 'L0000001');

-- -----------------------------------------------------------------------------
-- 8) USERS - Players (120 total, 12 per team = 10 teams)
-- Players sign up WITHOUT a team, then get transferred
-- -----------------------------------------------------------------------------

-- Disable the auto-market trigger temporarily for bulk insert
SET @DISABLE_TRIGGERS = 1;

-- Generate 120 players (P0000001 to P0000120)
INSERT INTO user (user_ID, user_name, password, role, is_deleted)
SELECT 
    CONCAT('P', LPAD(n, 7, '0')),
    CONCAT('player_', n),
    '123',
    'player',
    FALSE
FROM (
    SELECT @row := @row + 1 AS n
    FROM (SELECT 0 UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 
          UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) a,
         (SELECT 0 UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 
          UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) b,
         (SELECT 0 UNION SELECT 1) c,
         (SELECT @row := 0) r
    LIMIT 120
) nums;

-- Insert player details
INSERT INTO player (user_ID, position, canPlay, height, weight, age, nationality, wage, contract_date, contract_end_date, market_status, listing_price)
SELECT 
    CONCAT('P', LPAD(n, 7, '0')),
    CASE (n MOD 4)
        WHEN 0 THEN 'Goalkeeper'
        WHEN 1 THEN 'Defender'
        WHEN 2 THEN 'Midfielder'
        WHEN 3 THEN 'Forward'
    END,
    TRUE,
    170 + (n MOD 25),
    65 + (n MOD 20),
    18 + (n MOD 18),
    'Turkey',
    50000 + (n * 1000),
    '2025-09-01',
    '2027-06-30',
    'transferred',
    100000 + (n * 5000)
FROM (
    SELECT @row2 := @row2 + 1 AS n
    FROM (SELECT 0 UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 
          UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) a,
         (SELECT 0 UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 
          UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) b,
         (SELECT 0 UNION SELECT 1) c,
         (SELECT @row2 := 0) r
    LIMIT 120
) nums;

-- Assign players to teams (12 players per team)
INSERT INTO player_in_team (player_ID, team_ID, jersey_number, contract_start, contract_end)
SELECT 
    CONCAT('P', LPAD(n, 7, '0')),
    CONCAT('T', LPAD(((n-1) DIV 12) + 1, 7, '0')),
    ((n-1) MOD 12) + 1,
    '2025-09-01',
    '2027-06-30'
FROM (
    SELECT @row3 := @row3 + 1 AS n
    FROM (SELECT 0 UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 
          UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) a,
         (SELECT 0 UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 
          UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) b,
         (SELECT 0 UNION SELECT 1) c,
         (SELECT @row3 := 0) r
    LIMIT 120
) nums;

-- -----------------------------------------------------------------------------
-- 9) SAMPLE PAST MATCH (played, with results)
-- -----------------------------------------------------------------------------

-- Match 1: Galatasaray vs Fenerbahce (2-1) on 2025-09-07
-- Move MATCH001 into the same week as other December matches (week containing 11 Dec 2025)
INSERT INTO `match` (match_id, host_team_score, away_team_score, status_code, match_status, round_no, day, month, year, week, season, leagueID, host_team_ID, away_team_ID, referee_ID, host_roster_locked, away_roster_locked)
VALUES ('MATCH001', 2, 1, 2, 'played', 1, 7, 12, 2025, 50, '2025/26', 'L0000001', 'T0000001', 'T0000002', 'R0000001', TRUE, TRUE);

-- Referee assignment
INSERT INTO direct (match_id, referee_ID) VALUES ('MATCH001', 'R0000001');

-- Create statistics for players in the match
INSERT INTO statistic (statistic_ID, goal, assist, pass, corner, throw_in) VALUES
('STAT0001', 1, 0, 45, 2, 1),  -- P0000001 (scorer)
('STAT0002', 1, 1, 38, 1, 0),  -- P0000002 (scorer + assist)
('STAT0003', 0, 1, 52, 3, 2),  -- P0000003 (assist)
('STAT0004', 0, 0, 41, 0, 1),  -- P0000004
('STAT0005', 0, 0, 35, 1, 0),  -- P0000005
('STAT0006', 0, 0, 28, 0, 0),  -- P0000006
('STAT0013', 1, 0, 42, 2, 1),  -- P0000013 (scorer for away)
('STAT0014', 0, 1, 39, 1, 0),  -- P0000014 (assist)
('STAT0015', 0, 0, 48, 2, 1),  -- P0000015
('STAT0016', 0, 0, 36, 0, 0),  -- P0000016
('STAT0017', 0, 0, 33, 1, 0),  -- P0000017
('STAT0018', 0, 0, 25, 0, 0);  -- P0000018

-- Match roster (6 per team)
INSERT INTO match_roster_player (match_id, player_ID, team_ID, slot_no, is_substitute, statistic_ID) VALUES
('MATCH001', 'P0000001', 'T0000001', 1, FALSE, 'STAT0001'),
('MATCH001', 'P0000002', 'T0000001', 2, FALSE, 'STAT0002'),
('MATCH001', 'P0000003', 'T0000001', 3, FALSE, 'STAT0003'),
('MATCH001', 'P0000004', 'T0000001', 4, FALSE, 'STAT0004'),
('MATCH001', 'P0000005', 'T0000001', 5, FALSE, 'STAT0005'),
('MATCH001', 'P0000006', 'T0000001', 6, FALSE, 'STAT0006'),
('MATCH001', 'P0000013', 'T0000002', 1, FALSE, 'STAT0013'),
('MATCH001', 'P0000014', 'T0000002', 2, FALSE, 'STAT0014'),
('MATCH001', 'P0000015', 'T0000002', 3, FALSE, 'STAT0015'),
('MATCH001', 'P0000016', 'T0000002', 4, FALSE, 'STAT0016'),
('MATCH001', 'P0000017', 'T0000002', 5, FALSE, 'STAT0017'),
('MATCH001', 'P0000018', 'T0000002', 6, FALSE, 'STAT0018');

-- Match events
INSERT INTO match_event (event_id, match_id, team_ID, player_ID, assist_player_ID, minute, event_type, note) VALUES
('EVT0000001', 'MATCH001', 'T0000001', 'P0000001', 'P0000003', 23, 'goal', 'Header from corner'),
('EVT0000002', 'MATCH001', 'T0000002', 'P0000013', 'P0000014', 45, 'goal', 'Counter attack finish'),
('EVT0000003', 'MATCH001', 'T0000001', 'P0000002', NULL, 78, 'goal', 'Penalty kick'),
('EVT0000004', 'MATCH001', 'T0000002', 'P0000017', NULL, 55, 'yellow', 'Tactical foul');

-- Card history (yellow card for P0000017)
INSERT INTO player_card_history (card_ID, player_ID, match_id, minute, card_type) VALUES
('CARD0001', 'P0000017', 'MATCH001', 55, 'Yellow');

-- Update league points based on result
UPDATE team SET league_point = 3 WHERE team_ID = 'T0000001';  -- Winner
UPDATE team SET league_point = 0 WHERE team_ID = 'T0000002';  -- Loser

-- -----------------------------------------------------------------------------
-- 9.1) SAMPLE INJURIES (for testing Medical Staff page)
-- -----------------------------------------------------------------------------
INSERT INTO injury_history (user_ID, severity, injury_start_date, recovery_end_date, match_id) VALUES
('P0000003', 'serious', '2025-12-01', '2025-12-20', 'MATCH001'),
('P0000005', 'medium', '2025-12-05', '2025-12-15', NULL),
('P0000007', 'minor', '2025-12-10', '2025-12-14', NULL),
('P0000015', 'serious', '2025-11-25', '2025-12-25', 'MATCH001'),
('P0000027', 'medium', '2025-12-08', '2025-12-18', NULL);

-- Update canPlay status for injured players
UPDATE player SET canPlay = FALSE WHERE user_ID IN ('P0000003', 'P0000005', 'P0000015');
UPDATE player SET canPlay = TRUE WHERE user_ID IN ('P0000007', 'P0000027');  -- Minor injuries can still play

-- -----------------------------------------------------------------------------
-- 10) MORE PAST MATCHES (played in December)
-- -----------------------------------------------------------------------------

-- Match 2: Besiktas 1-1 Trabzonspor (2025-12-08)
INSERT INTO `match` (match_id, host_team_score, away_team_score, status_code, match_status, round_no, day, month, year, week, season, leagueID, host_team_ID, away_team_ID, referee_ID, host_roster_locked, away_roster_locked)
VALUES ('MATCH002', 1, 1, 2, 'played', 2, 8, 12, 2025, 50, '2025/26', 'L0000001', 'T0000003', 'T0000004', 'R0000002', TRUE, TRUE);

INSERT INTO direct (match_id, referee_ID) VALUES ('MATCH002', 'R0000002');

-- Update league points for draw
UPDATE team SET league_point = league_point + 1 WHERE team_ID IN ('T0000003', 'T0000004');

-- Match 3: Basaksehir 2-0 Konyaspor (2025-12-09)
INSERT INTO `match` (match_id, host_team_score, away_team_score, status_code, match_status, round_no, day, month, year, week, season, leagueID, host_team_ID, away_team_ID, referee_ID, host_roster_locked, away_roster_locked)
VALUES ('MATCH003', 2, 0, 2, 'played', 2, 9, 12, 2025, 50, '2025/26', 'L0000001', 'T0000005', 'T0000006', 'R0000003', TRUE, TRUE);

INSERT INTO direct (match_id, referee_ID) VALUES ('MATCH003', 'R0000003');

-- Update league points for win
UPDATE team SET league_point = league_point + 3 WHERE team_ID = 'T0000005';

INSERT INTO direct (match_id, referee_ID) VALUES ('MATCH003', 'R0000003');

-- -----------------------------------------------------------------------------
-- 11) SAMPLE FREE AGENT (player not in any team - in market)
-- -----------------------------------------------------------------------------
INSERT INTO user (user_ID, user_name, password, role, is_deleted) VALUES
('P0000121', 'free_agent_1', '123', 'player', FALSE);

INSERT INTO player (user_ID, position, canPlay, height, weight, age, nationality, wage, market_status, listing_price)
VALUES ('P0000121', 'Forward', TRUE, 185, 78, 24, 'Brazil', 75000, 'listed', 500000);

-- Manual listing since trigger already fired
-- INSERT INTO player_market_listing (listing_id, player_ID, listed_by_team, price, status)
-- VALUES ('LFRAGT001', 'P0000121', NULL, 500000, 'listed');

-- -----------------------------------------------------------------------------
-- DONE
-- -----------------------------------------------------------------------------
SELECT 'Seed data loaded successfully!' AS status;
