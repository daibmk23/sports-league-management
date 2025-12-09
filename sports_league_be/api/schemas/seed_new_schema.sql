-- Seed script for the Sports League Management System (New Schema)
-- Creates: 1 league, 4 stadiums, 4 teams, 1 admin
-- Teams will be available for coach/medical_staff registration
-- No players initially - they register through the app

SET FOREIGN_KEY_CHECKS=0;

-- Clear existing data
TRUNCATE TABLE player_season_stats;
TRUNCATE TABLE season_budget;
TRUNCATE TABLE training_participation;
TRUNCATE TABLE training_session;
TRUNCATE TABLE player_card_status;
TRUNCATE TABLE medical_approval;
TRUNCATE TABLE medical_treatment;
TRUNCATE TABLE player_injury;
TRUNCATE TABLE injury_detail;
TRUNCATE TABLE card_detail;
TRUNCATE TABLE goal_detail;
TRUNCATE TABLE match_event;
TRUNCATE TABLE match_roster;
TRUNCATE TABLE `match`;
TRUNCATE TABLE transfer_offer;
TRUNCATE TABLE market_listing;
TRUNCATE TABLE player_contract;
TRUNCATE TABLE player;
TRUNCATE TABLE medical_staff;
TRUNCATE TABLE coach;
TRUNCATE TABLE referee;
TRUNCATE TABLE admin;
TRUNCATE TABLE team;
TRUNCATE TABLE stadium;
TRUNCATE TABLE league;
TRUNCATE TABLE user;

SET FOREIGN_KEY_CHECKS=1;

-- Create 1 League
INSERT INTO league (league_ID, name, country, season, current_week, current_day, current_month, current_year, start_day, start_month, start_year, is_transfer_window_open, is_started, is_finished)
VALUES ('L0000001', 'Türkiye Süper Lig', 'Türkiye', '2024-2025', 0, 1, 9, 2025, 1, 9, 2025, TRUE, FALSE, FALSE);

-- Create 4 Stadiums
INSERT INTO stadium (stadium_ID, name, city, capacity) VALUES
('S0000001', 'Türk Telekom Stadyumu', 'İstanbul', 52500),
('S0000002', 'Şükrü Saracoğlu Stadyumu', 'İstanbul', 50509),
('S0000003', 'Vodafone Park', 'İstanbul', 42590),
('S0000004', 'Atatürk Olimpiyat Stadı', 'İstanbul', 76092);

-- Create 4 Teams (no coaches yet - they register)
INSERT INTO team (team_ID, name, budget, league_ID, stadium_ID) VALUES
('T0000001', 'Galatasaray SK', 5000000.00, 'L0000001', 'S0000001'),
('T0000002', 'Fenerbahçe SK', 5000000.00, 'L0000001', 'S0000002'),
('T0000003', 'Beşiktaş JK', 5000000.00, 'L0000001', 'S0000003'),
('T0000004', 'Trabzonspor', 4000000.00, 'L0000001', 'S0000004');

-- Create 1 Admin user
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted)
VALUES ('A0000001', 'admin', '123', 'admin@league.com', 'admin', FALSE);

INSERT INTO admin (user_ID, phone_number)
VALUES ('A0000001', '+905551234567');

SELECT 'Seed data inserted successfully!' AS status;
SELECT 'Created:' AS info, 
       (SELECT COUNT(*) FROM league) AS leagues,
       (SELECT COUNT(*) FROM team) AS teams,
       (SELECT COUNT(*) FROM stadium) AS stadiums,
       (SELECT COUNT(*) FROM user WHERE role = 'admin') AS admins;
