-- Seed script for the SLMS MySQL database
-- Generates: 1 league, 50 stadiums, 50 teams, 50 admins, 50 coaches,
-- 50 referees, 50 medical staff, and 600 players.
-- Passwords are stored as '123' (plaintext accepted by current auth fallback).

SET FOREIGN_KEY_CHECKS=0;

TRUNCATE TABLE player_card_history;
TRUNCATE TABLE match_roster_player;
TRUNCATE TABLE training_roster;
TRUNCATE TABLE injury_history;
TRUNCATE TABLE transfer_offer;
TRUNCATE TABLE player_report;
TRUNCATE TABLE statistic;
TRUNCATE TABLE direct;
TRUNCATE TABLE `match`;
TRUNCATE TABLE team;
TRUNCATE TABLE league;
TRUNCATE TABLE stadium;
TRUNCATE TABLE medical_staff;
TRUNCATE TABLE referee;
TRUNCATE TABLE coach;
TRUNCATE TABLE player_in_team;
TRUNCATE TABLE player;
TRUNCATE TABLE admin;
TRUNCATE TABLE user;

SET FOREIGN_KEY_CHECKS=1;

-- helper numbers table 1..600
DROP TEMPORARY TABLE IF EXISTS tmp_nums;
CREATE TEMPORARY TABLE tmp_nums (n INT PRIMARY KEY);
INSERT INTO tmp_nums (n)
SELECT ones.n + tens.n*10 + hundreds.n*100 + 1 AS n
FROM (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) ones
CROSS JOIN (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) tens
CROSS JOIN (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) hundreds
WHERE ones.n + tens.n*10 + hundreds.n*100 + 1 <= 600;

-- 1 league
INSERT INTO league (leagueID, level, week, season, day, start_day, start_month, start_year)
VALUES ('L0000001', 1, 0, '2025/26', 1, 1, 8, 2025);

-- 50 stadiums
INSERT INTO stadium (stadium_ID, city, capacity)
SELECT CONCAT('S', LPAD(n, 7, '0')), CONCAT('City_', n), 15000 + n*100
FROM tmp_nums WHERE n <= 50;

-- 50 teams (coach_ID NULL for now, unique stadiums)
INSERT INTO team (team_ID, name, league_point, budget, leagueID, stadium_ID, coach_ID)
SELECT
  CONCAT('T', LPAD(n, 7, '0')),
  CONCAT('Team_', n),
  0,
  1000000 + n*10000,
  'L0000001',
  CONCAT('S', LPAD(n, 7, '0')),
  NULL
FROM tmp_nums WHERE n <= 50;

-- users: 50 admins (A), 50 coaches (C), 50 referees (R), 50 medical (M), 600 players (P)
INSERT INTO user (user_ID, user_name, password, is_deleted)
SELECT CONCAT('A', LPAD(n, 7, '0')), CONCAT('admin_', n), '123', FALSE FROM tmp_nums WHERE n <= 50;
INSERT INTO user (user_ID, user_name, password, is_deleted)
SELECT CONCAT('C', LPAD(n, 7, '0')), CONCAT('coach_', n), '123', FALSE FROM tmp_nums WHERE n <= 50;
INSERT INTO user (user_ID, user_name, password, is_deleted)
SELECT CONCAT('R', LPAD(n, 7, '0')), CONCAT('referee_', n), '123', FALSE FROM tmp_nums WHERE n <= 50;
INSERT INTO user (user_ID, user_name, password, is_deleted)
SELECT CONCAT('M', LPAD(n, 7, '0')), CONCAT('med_', n), '123', FALSE FROM tmp_nums WHERE n <= 50;
INSERT INTO user (user_ID, user_name, password, is_deleted)
SELECT CONCAT('P', LPAD(n, 7, '0')), CONCAT('player_', n), '123', FALSE FROM tmp_nums WHERE n <= 600;

-- admins
INSERT INTO admin (user_ID, email)
SELECT CONCAT('A', LPAD(n, 7, '0')), CONCAT('admin_', n, '@example.com')
FROM tmp_nums WHERE n <= 50;

-- coaches
INSERT INTO coach (user_ID, prefferred_formation, winRate)
SELECT CONCAT('C', LPAD(n, 7, '0')), '4-3-3', 0.00
FROM tmp_nums WHERE n <= 50;

-- referees
INSERT INTO referee (user_ID, licence_no, managed_matches, years_of_experience)
SELECT CONCAT('R', LPAD(n, 7, '0')), CONCAT('LIC-', LPAD(n, 5, '0')), 0, (n MOD 10)
FROM tmp_nums WHERE n <= 50;

-- medical staff (assign each to a distinct team_ID)
INSERT INTO medical_staff (user_ID, year_of_experience, team_ID)
SELECT CONCAT('M', LPAD(n, 7, '0')), 5 + (n MOD 10), CONCAT('T', LPAD(n, 7, '0'))
FROM tmp_nums WHERE n <= 50;

-- players
INSERT INTO player (user_ID, position, canPlay, height, weight, age, nationality, wage, contract_date, contract_end_date)
SELECT
  CONCAT('P', LPAD(n, 7, '0')),
  CASE
    WHEN n MOD 4 = 0 THEN 'Forward'
    WHEN n MOD 4 = 1 THEN 'Midfielder'
    WHEN n MOD 4 = 2 THEN 'Defender'
    ELSE 'Goalkeeper'
  END,
  TRUE,
  170 + (n MOD 20),
  65 + (n MOD 25),
  18 + (n MOD 15),
  CONCAT('Country_', LPAD((n MOD 50) + 1, 2, '0')),
  50000 + (n * 10),
  '2025-01-01',
  '2026-01-01'
FROM tmp_nums WHERE n <= 600;

-- assign players to teams evenly, jerseys 1..20 cycling
INSERT INTO player_in_team (player_ID, team_ID, jersey_number)
SELECT
  CONCAT('P', LPAD(n, 7, '0')),
  CONCAT('T', LPAD(((n-1) DIV 12) + 1, 7, '0')),
  ((n-1) MOD 12) + 1
FROM tmp_nums WHERE n <= 600;

-- attach coaches to teams (1:1)
UPDATE team t
JOIN (
  SELECT CONCAT('T', LPAD(n,7,'0')) AS team_ID, CONCAT('C', LPAD(n,7,'0')) AS coach_ID
  FROM tmp_nums WHERE n <= 50
) c ON c.team_ID = t.team_ID
SET t.coach_ID = c.coach_ID;

-- cleanup
DROP TEMPORARY TABLE IF EXISTS tmp_nums;
