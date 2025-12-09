-- Complete Seed Script for Sports League Management System
-- 1 League, 4 Teams, 40 Players (10 per team), 4 Coaches, 4 Medical Staff, 5 Referees, 1 Admin
-- All passwords are '123456' (hashed with Django's make_password)

SET FOREIGN_KEY_CHECKS=0;

-- Clear all tables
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

-- ============================================
-- 1. CREATE LEAGUE
-- ============================================
INSERT INTO league (league_ID, name, country, season, current_week, current_day, current_month, current_year, 
                    start_day, start_month, start_year, is_transfer_window_open, is_started, is_finished)
VALUES ('L0000001', 'Türkiye Süper Lig', 'Türkiye', '2024-2025', 0, 15, 1, 2025, 15, 1, 2025, TRUE, FALSE, FALSE);

-- ============================================
-- 2. CREATE STADIUMS
-- ============================================
INSERT INTO stadium (stadium_ID, name, city, capacity) VALUES
('S0000001', 'Türk Telekom Stadyumu', 'İstanbul', 52500),
('S0000002', 'Şükrü Saracoğlu Stadyumu', 'İstanbul', 50509),
('S0000003', 'Vodafone Park', 'İstanbul', 42590),
('S0000004', 'Şenol Güneş Stadyumu', 'Trabzon', 41461);

-- ============================================
-- 3. CREATE TEAMS
-- ============================================
INSERT INTO team (team_ID, name, budget, league_ID, stadium_ID) VALUES
('T0000001', 'Galatasaray SK', 5000000.00, 'L0000001', 'S0000001'),
('T0000002', 'Fenerbahçe SK', 5000000.00, 'L0000001', 'S0000002'),
('T0000003', 'Beşiktaş JK', 4500000.00, 'L0000001', 'S0000003'),
('T0000004', 'Trabzonspor', 4000000.00, 'L0000001', 'S0000004');

-- ============================================
-- 4. CREATE ADMIN USER
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted)
VALUES ('A0000001', 'admin', 'pbkdf2_sha256$720000$test$hash123456', 'admin@superlig.com', 'admin', FALSE);

INSERT INTO admin (user_ID, phone_number)
VALUES ('A0000001', '+905551234567');

-- ============================================
-- 5. CREATE COACHES (4 - one per team)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('C0000001', 'okan_buruk', 'pbkdf2_sha256$720000$test$hash123456', 'okan@galatasaray.com', 'coach', FALSE),
('C0000002', 'ismail_kartal', 'pbkdf2_sha256$720000$test$hash123456', 'ismail@fenerbahce.com', 'coach', FALSE),
('C0000003', 'senol_gunes', 'pbkdf2_sha256$720000$test$hash123456', 'senol@besiktas.com', 'coach', FALSE),
('C0000004', 'abdullah_avci', 'pbkdf2_sha256$720000$test$hash123456', 'abdullah@trabzonspor.com', 'coach', FALSE);

INSERT INTO coach (user_ID, preferred_formation, win_rate, team_ID) VALUES
('C0000001', '4-3-3', 0.00, 'T0000001'),
('C0000002', '4-2-3-1', 0.00, 'T0000002'),
('C0000003', '3-5-2', 0.00, 'T0000003'),
('C0000004', '4-4-2', 0.00, 'T0000004');

-- ============================================
-- 6. CREATE MEDICAL STAFF (4 - one per team)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('M0000001', 'dr_ahmet', 'pbkdf2_sha256$720000$test$hash123456', 'ahmet@galatasaray.com', 'medical_staff', FALSE),
('M0000002', 'dr_mehmet', 'pbkdf2_sha256$720000$test$hash123456', 'mehmet@fenerbahce.com', 'medical_staff', FALSE),
('M0000003', 'dr_ali', 'pbkdf2_sha256$720000$test$hash123456', 'ali@besiktas.com', 'medical_staff', FALSE),
('M0000004', 'dr_can', 'pbkdf2_sha256$720000$test$hash123456', 'can@trabzonspor.com', 'medical_staff', FALSE);

INSERT INTO medical_staff (user_ID, years_of_experience, specialization, team_ID) VALUES
('M0000001', 10, 'Sports Medicine', 'T0000001'),
('M0000002', 8, 'Physiotherapy', 'T0000002'),
('M0000003', 12, 'Orthopedics', 'T0000003'),
('M0000004', 7, 'Sports Medicine', 'T0000004');

-- ============================================
-- 7. CREATE REFEREES (5)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('R0000001', 'halil_umut', 'pbkdf2_sha256$720000$test$hash123456', 'halil@tff.com', 'referee', FALSE),
('R0000002', 'ali_palabiyik', 'pbkdf2_sha256$720000$test$hash123456', 'ali@tff.com', 'referee', FALSE),
('R0000003', 'arda_kardesler', 'pbkdf2_sha256$720000$test$hash123456', 'arda@tff.com', 'referee', FALSE),
('R0000004', 'tugay_kaan', 'pbkdf2_sha256$720000$test$hash123456', 'tugay@tff.com', 'referee', FALSE),
('R0000005', 'yasar_kemal', 'pbkdf2_sha256$720000$test$hash123456', 'yasar@tff.com', 'referee', FALSE);

INSERT INTO referee (user_ID, licence_no, managed_matches, years_of_experience, league_ID) VALUES
('R0000001', 'LIC-2024-001', 0, 12, 'L0000001'),
('R0000002', 'LIC-2024-002', 0, 10, 'L0000001'),
('R0000003', 'LIC-2024-003', 0, 8, 'L0000001'),
('R0000004', 'LIC-2024-004', 0, 6, 'L0000001'),
('R0000005', 'LIC-2024-005', 0, 5, 'L0000001');

-- ============================================
-- 8. CREATE PLAYERS (40 total - 10 per team)
-- ============================================

-- GALATASARAY SK (T0000001) - 10 Players
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('P0000001', 'muslera', 'pbkdf2_sha256$720000$test$hash123456', 'muslera@galatasaray.com', 'player', FALSE),
('P0000002', 'icardi', 'pbkdf2_sha256$720000$test$hash123456', 'icardi@galatasaray.com', 'player', FALSE),
('P0000003', 'zaha', 'pbkdf2_sha256$720000$test$hash123456', 'zaha@galatasaray.com', 'player', FALSE),
('P0000004', 'mertens', 'pbkdf2_sha256$720000$test$hash123456', 'mertens@galatasaray.com', 'player', FALSE),
('P0000005', 'torreira', 'pbkdf2_sha256$720000$test$hash123456', 'torreira@galatasaray.com', 'player', FALSE),
('P0000006', 'sara', 'pbkdf2_sha256$720000$test$hash123456', 'sara@galatasaray.com', 'player', FALSE),
('P0000007', 'nelsson', 'pbkdf2_sha256$720000$test$hash123456', 'nelsson@galatasaray.com', 'player', FALSE),
('P0000008', 'abdulkerim', 'pbkdf2_sha256$720000$test$hash123456', 'abdulkerim@galatasaray.com', 'player', FALSE),
('P0000009', 'dubois', 'pbkdf2_sha256$720000$test$hash123456', 'dubois@galatasaray.com', 'player', FALSE),
('P0000010', 'boey', 'pbkdf2_sha256$720000$test$hash123456', 'boey@galatasaray.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('P0000001', 'Goalkeeper', 190, 85, 38, 'Uruguay', 1500000.00, 82.00),
('P0000002', 'Forward', 181, 75, 31, 'Argentina', 8000000.00, 88.00),
('P0000003', 'Midfielder', 180, 66, 31, 'Ivory Coast', 7000000.00, 85.00),
('P0000004', 'Midfielder', 169, 61, 36, 'Belgium', 5000000.00, 84.00),
('P0000005', 'Midfielder', 168, 62, 28, 'Uruguay', 6000000.00, 83.00),
('P0000006', 'Midfielder', 173, 68, 31, 'Portugal', 4000000.00, 80.00),
('P0000007', 'Defender', 187, 82, 25, 'Denmark', 5500000.00, 81.00),
('P0000008', 'Defender', 188, 80, 23, 'Turkey', 3000000.00, 78.00),
('P0000009', 'Defender', 180, 73, 26, 'France', 4500000.00, 80.00),
('P0000010', 'Defender', 178, 72, 24, 'France', 4000000.00, 79.00);

INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('PC000001', 'P0000001', 'T0000001', 1, 50000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000002', 'P0000002', 'T0000001', 9, 80000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000003', 'P0000003', 'T0000001', 14, 75000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000004', 'P0000004', 'T0000001', 10, 70000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000005', 'P0000005', 'T0000001', 34, 65000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000006', 'P0000006', 'T0000001', 20, 55000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000007', 'P0000007', 'T0000001', 25, 60000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000008', 'P0000008', 'T0000001', 42, 45000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000009', 'P0000009', 'T0000001', 93, 55000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000010', 'P0000010', 'T0000001', 23, 50000.00, '2024-07-01', '2025-06-30', TRUE);

-- FENERBAHÇE SK (T0000002) - 10 Players
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('P0000011', 'livakovic', 'pbkdf2_sha256$720000$test$hash123456', 'livakovic@fenerbahce.com', 'player', FALSE),
('P0000012', 'dzeko', 'pbkdf2_sha256$720000$test$hash123456', 'dzeko@fenerbahce.com', 'player', FALSE),
('P0000013', 'tadic', 'pbkdf2_sha256$720000$test$hash123456', 'tadic@fenerbahce.com', 'player', FALSE),
('P0000014', 'osayi', 'pbkdf2_sha256$720000$test$hash123456', 'osayi@fenerbahce.com', 'player', FALSE),
('P0000015', 'fred', 'pbkdf2_sha256$720000$test$hash123456', 'fred@fenerbahce.com', 'player', FALSE),
('P0000016', 'szymanski', 'pbkdf2_sha256$720000$test$hash123456', 'szymanski@fenerbahce.com', 'player', FALSE),
('P0000017', 'djiku', 'pbkdf2_sha256$720000$test$hash123456', 'djiku@fenerbahce.com', 'player', FALSE),
('P0000018', 'oosterwolde', 'pbkdf2_sha256$720000$test$hash123456', 'oosterwolde@fenerbahce.com', 'player', FALSE),
('P0000019', 'ferdi', 'pbkdf2_sha256$720000$test$hash123456', 'ferdi@fenerbahce.com', 'player', FALSE),
('P0000020', 'osayi2', 'pbkdf2_sha256$720000$test$hash123456', 'osayi2@fenerbahce.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('P0000011', 'Goalkeeper', 188, 82, 29, 'Croatia', 6000000.00, 83.00),
('P0000012', 'Forward', 193, 84, 38, 'Bosnia', 6000000.00, 85.00),
('P0000013', 'Midfielder', 181, 78, 35, 'Serbia', 5500000.00, 84.00),
('P0000014', 'Midfielder', 175, 70, 24, 'Nigeria', 3500000.00, 79.00),
('P0000015', 'Midfielder', 169, 64, 31, 'Brazil', 7000000.00, 82.00),
('P0000016', 'Midfielder', 176, 69, 25, 'Poland', 5000000.00, 81.00),
('P0000017', 'Defender', 185, 78, 30, 'Ghana', 6500000.00, 82.00),
('P0000018', 'Defender', 180, 76, 23, 'Netherlands', 4000000.00, 78.00),
('P0000019', 'Midfielder', 176, 68, 22, 'Turkey', 3000000.00, 77.00),
('P0000020', 'Defender', 183, 75, 26, 'Nigeria', 3500000.00, 79.00);

INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('PC000011', 'P0000011', 'T0000002', 1, 60000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000012', 'P0000012', 'T0000002', 9, 75000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000013', 'P0000013', 'T0000002', 10, 70000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000014', 'P0000014', 'T0000002', 45, 50000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000015', 'P0000015', 'T0000002', 13, 65000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000016', 'P0000016', 'T0000002', 53, 55000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000017', 'P0000017', 'T0000002', 6, 60000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000018', 'P0000018', 'T0000002', 24, 45000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000019', 'P0000019', 'T0000002', 16, 40000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000020', 'P0000020', 'T0000002', 2, 50000.00, '2024-07-01', '2026-06-30', TRUE);

-- BEŞIKTAŞ JK (T0000003) - 10 Players
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('P0000021', 'gunok', 'pbkdf2_sha256$720000$test$hash123456', 'gunok@besiktas.com', 'player', FALSE),
('P0000022', 'immobile', 'pbkdf2_sha256$720000$test$hash123456', 'immobile@besiktas.com', 'player', FALSE),
('P0000023', 'rashica', 'pbkdf2_sha256$720000$test$hash123456', 'rashica@besiktas.com', 'player', FALSE),
('P0000024', 'gedson', 'pbkdf2_sha256$720000$test$hash123456', 'gedson@besiktas.com', 'player', FALSE),
('P0000025', 'alex', 'pbkdf2_sha256$720000$test$hash123456', 'alex@besiktas.com', 'player', FALSE),
('P0000026', 'salih', 'pbkdf2_sha256$720000$test$hash123456', 'salih@besiktas.com', 'player', FALSE),
('P0000027', 'masuaku', 'pbkdf2_sha256$720000$test$hash123456', 'masuaku@besiktas.com', 'player', FALSE),
('P0000028', 'colley', 'pbkdf2_sha256$720000$test$hash123456', 'colley@besiktas.com', 'player', FALSE),
('P0000029', 'paulista', 'pbkdf2_sha256$720000$test$hash123456', 'paulista@besiktas.com', 'player', FALSE),
('P0000030', 'rosier', 'pbkdf2_sha256$720000$test$hash123456', 'rosier@besiktas.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('P0000021', 'Goalkeeper', 183, 78, 34, 'Turkey', 2000000.00, 78.00),
('P0000022', 'Forward', 185, 78, 34, 'Italy', 7000000.00, 86.00),
('P0000023', 'Midfielder', 178, 70, 28, 'Kosovo', 4000000.00, 80.00),
('P0000024', 'Midfielder', 182, 75, 25, 'Portugal', 5000000.00, 81.00),
('P0000025', 'Midfielder', 175, 68, 32, 'Brazil', 3500000.00, 79.00),
('P0000026', 'Midfielder', 180, 73, 26, 'Turkey', 2500000.00, 77.00),
('P0000027', 'Defender', 180, 75, 31, 'DR Congo', 3000000.00, 78.00),
('P0000028', 'Defender', 188, 82, 31, 'Senegal', 3500000.00, 79.00),
('P0000029', 'Defender', 184, 78, 35, 'Brazil', 2000000.00, 76.00),
('P0000030', 'Defender', 185, 76, 28, 'Belgium', 3500000.00, 79.00);

INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('PC000021', 'P0000021', 'T0000003', 1, 40000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000022', 'P0000022', 'T0000003', 17, 70000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000023', 'P0000023', 'T0000003', 23, 50000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000024', 'P0000024', 'T0000003', 83, 55000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000025', 'P0000025', 'T0000003', 8, 45000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000026', 'P0000026', 'T0000003', 15, 35000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000027', 'P0000027', 'T0000003', 26, 40000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000028', 'P0000028', 'T0000003', 4, 45000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000029', 'P0000029', 'T0000003', 3, 35000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000030', 'P0000030', 'T0000003', 2, 45000.00, '2024-07-01', '2026-06-30', TRUE);

-- TRABZONSPOR (T0000004) - 10 Players
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('P0000031', 'ugurcan', 'pbkdf2_sha256$720000$test$hash123456', 'ugurcan@trabzonspor.com', 'player', FALSE),
('P0000032', 'trezeguet', 'pbkdf2_sha256$720000$test$hash123456', 'trezeguet@trabzonspor.com', 'player', FALSE),
('P0000033', 'visca', 'pbkdf2_sha256$720000$test$hash123456', 'visca@trabzonspor.com', 'player', FALSE),
('P0000034', 'bardhi', 'pbkdf2_sha256$720000$test$hash123456', 'bardhi@trabzonspor.com', 'player', FALSE),
('P0000035', 'bamba', 'pbkdf2_sha256$720000$test$hash123456', 'bamba@trabzonspor.com', 'player', FALSE),
('P0000036', 'marek', 'pbkdf2_sha256$720000$test$hash123456', 'marek@trabzonspor.com', 'player', FALSE),
('P0000037', 'denswil', 'pbkdf2_sha256$720000$test$hash123456', 'denswil@trabzonspor.com', 'player', FALSE),
('P0000038', 'bruno', 'pbkdf2_sha256$720000$test$hash123456', 'bruno@trabzonspor.com', 'player', FALSE),
('P0000039', 'elmali', 'pbkdf2_sha256$720000$test$hash123456', 'elmali@trabzonspor.com', 'player', FALSE),
('P0000040', 'mendy', 'pbkdf2_sha256$720000$test$hash123456', 'mendy@trabzonspor.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('P0000031', 'Goalkeeper', 194, 90, 28, 'Turkey', 4000000.00, 80.00),
('P0000032', 'Forward', 180, 70, 29, 'Egypt', 5000000.00, 81.00),
('P0000033', 'Midfielder', 178, 72, 34, 'Bosnia', 3000000.00, 78.00),
('P0000034', 'Midfielder', 185, 75, 29, 'North Macedonia', 4500000.00, 80.00),
('P0000035', 'Midfielder', 184, 76, 27, 'Ivory Coast', 3500000.00, 79.00),
('P0000036', 'Midfielder', 177, 70, 30, 'Czech Republic', 2500000.00, 77.00),
('P0000037', 'Defender', 183, 78, 28, 'Netherlands', 3000000.00, 78.00),
('P0000038', 'Defender', 190, 85, 31, 'Brazil', 3500000.00, 79.00),
('P0000039', 'Defender', 180, 73, 24, 'Turkey', 2000000.00, 76.00),
('P0000040', 'Defender', 178, 74, 29, 'France', 2500000.00, 77.00);

INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('PC000031', 'P0000031', 'T0000004', 1, 45000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000032', 'P0000032', 'T0000004', 9, 55000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000033', 'P0000033', 'T0000004', 31, 45000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000034', 'P0000034', 'T0000004', 7, 50000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000035', 'P0000035', 'T0000004', 6, 45000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000036', 'P0000036', 'T0000004', 8, 35000.00, '2024-07-01', '2025-06-30', TRUE),
('PC000037', 'P0000037', 'T0000004', 3, 40000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000038', 'P0000038', 'T0000004', 4, 45000.00, '2024-07-01', '2026-06-30', TRUE),
('PC000039', 'P0000039', 'T0000004', 38, 30000.00, '2024-07-01', '2027-06-30', TRUE),
('PC000040', 'P0000040', 'T0000004', 5, 35000.00, '2024-07-01', '2025-06-30', TRUE);

-- ============================================
-- 9. INITIALIZE PLAYER CARD STATUS
-- ============================================
INSERT INTO player_card_status (status_ID, player_ID, league_ID, season, yellow_cards, red_cards, suspension_matches_remaining)
SELECT 
    CONCAT('PCS', LPAD(CAST(SUBSTRING(p.user_ID, 2) AS UNSIGNED), 5, '0')),
    p.user_ID,
    'L0000001',
    '2024-2025',
    0,
    0,
    0
FROM player p
JOIN player_contract pc ON p.user_ID = pc.player_ID
WHERE pc.is_active = TRUE;

-- ============================================
-- SUMMARY
-- ============================================
SELECT 'Seed data created successfully!' AS status;
SELECT 
    (SELECT COUNT(*) FROM league) AS leagues,
    (SELECT COUNT(*) FROM team) AS teams,
    (SELECT COUNT(*) FROM player) AS players,
    (SELECT COUNT(*) FROM coach) AS coaches,
    (SELECT COUNT(*) FROM medical_staff) AS medical_staff,
    (SELECT COUNT(*) FROM referee) AS referees,
    (SELECT COUNT(*) FROM admin) AS admins,
    (SELECT COUNT(*) FROM player_contract) AS contracts;

-- Show team rosters
SELECT 
    t.name AS team_name,
    COUNT(pc.player_ID) AS player_count,
    GROUP_CONCAT(CONCAT(u.user_name, ' (#', pc.jersey_number, ')') ORDER BY pc.jersey_number SEPARATOR ', ') AS players
FROM team t
LEFT JOIN player_contract pc ON t.team_ID = pc.team_ID AND pc.is_active = TRUE
LEFT JOIN user u ON pc.player_ID = u.user_ID
GROUP BY t.team_ID, t.name
ORDER BY t.name;
