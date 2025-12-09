-- Sports League Management System - Demo Data
-- Date: December 9, 2025
-- All passwords: 123456

SET FOREIGN_KEY_CHECKS=0;

-- Clear all tables in correct order
DELETE FROM medical_approval;
DELETE FROM medical_treatment;
DELETE FROM player_injury;
DELETE FROM card_detail;
DELETE FROM injury_detail;
DELETE FROM goal_detail;
DELETE FROM match_event;
DELETE FROM match_roster;
DELETE FROM `match`;
DELETE FROM training_participation;
DELETE FROM training_session;
DELETE FROM player_card_status;
DELETE FROM player_season_stats;
DELETE FROM season_budget;
DELETE FROM transfer_offer;
DELETE FROM market_listing;
DELETE FROM player_contract;
DELETE FROM player;
DELETE FROM medical_staff;
DELETE FROM coach;
DELETE FROM referee;
DELETE FROM admin;
DELETE FROM team;
DELETE FROM stadium;
DELETE FROM league;
DELETE FROM user;

SET FOREIGN_KEY_CHECKS=1;

-- ============================================
-- LEAGUES (Current date: December 9, 2025)
-- ============================================
INSERT INTO league (league_ID, name, country, season, current_week, current_day, current_month, current_year, is_started, is_finished) VALUES
('LIG00001', 'Türkiye Süper Lig', 'Turkey', '2025-2026', 0, 9, 12, 2025, FALSE, FALSE),
('LIG00002', 'Premier League', 'England', '2025-2026', 0, 9, 12, 2025, FALSE, FALSE);

-- Seasons for leagues (season start/end and transfer flags)
INSERT INTO season (season_ID, league_ID, season, start_day, start_month, start_year, end_day, end_month, end_year, is_transfer_window_open, is_started, is_finished) VALUES
('SEA_LIG00001_2025', 'LIG00001', '2025-2026', 9, 12, 2025, 15, 5, 2026, TRUE, FALSE, FALSE),
('SEA_LIG00002_2025', 'LIG00002', '2025-2026', 9, 12, 2025, 15, 5, 2026, TRUE, FALSE, FALSE);

-- Initialize global app_state current date (system-wide)
INSERT INTO app_state (id, current_day, current_month, current_year) VALUES (1, 9, 12, 2025) ON DUPLICATE KEY UPDATE current_day=VALUES(current_day), current_month=VALUES(current_month), current_year=VALUES(current_year);

-- ============================================
-- STADIUMS
-- ============================================
INSERT INTO stadium (stadium_ID, name, city, capacity) VALUES
-- Turkey
('STD00001', 'Rams Park', 'İstanbul', 52650),
('STD00002', 'Şükrü Saracoğlu', 'İstanbul', 50509),
('STD00003', 'Vodafone Park', 'İstanbul', 41903),
('STD00004', 'Papara Park', 'Trabzon', 40782),
-- England
('STD00005', 'Old Trafford', 'Manchester', 74310),
('STD00006', 'Etihad Stadium', 'Manchester', 55017),
('STD00007', 'Anfield', 'Liverpool', 61276),
('STD00008', 'Stamford Bridge', 'London', 41837);

-- ============================================
-- ADMIN USER
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('ADM00001', 'admin', '123456', 'admin@league.com', 'admin', FALSE);

INSERT INTO admin (user_ID, phone_number) VALUES
('ADM00001', '+905550000001');

-- ============================================
-- TEAMS (4 Turkish + 4 English)
-- ============================================
INSERT INTO team (team_ID, name, budget, league_ID, stadium_ID) VALUES
-- Turkey Super Lig
('TEAM0001', 'Galatasaray', 50000000.00, 'LIG00001', 'STD00001'),
('TEAM0002', 'Fenerbahçe', 45000000.00, 'LIG00001', 'STD00002'),
('TEAM0003', 'Beşiktaş', 35000000.00, 'LIG00001', 'STD00003'),
('TEAM0004', 'Trabzonspor', 25000000.00, 'LIG00001', 'STD00004'),
-- Premier League
('TEAM0005', 'Manchester United', 100000000.00, 'LIG00002', 'STD00005'),
('TEAM0006', 'Manchester City', 150000000.00, 'LIG00002', 'STD00006'),
('TEAM0007', 'Liverpool', 120000000.00, 'LIG00002', 'STD00007'),
('TEAM0008', 'Chelsea', 110000000.00, 'LIG00002', 'STD00008');

-- ============================================
-- COACHES (One per team - REQUIRED)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('COC00001', 'Okan Buruk', '123456', 'coach.gs@mail.com', 'coach', FALSE),
('COC00002', 'Jose Mourinho', '123456', 'coach.fb@mail.com', 'coach', FALSE),
('COC00003', 'Giovanni van Bronckhorst', '123456', 'coach.bjk@mail.com', 'coach', FALSE),
('COC00004', 'Abdullah Avcı', '123456', 'coach.ts@mail.com', 'coach', FALSE),
('COC00005', 'Erik ten Hag', '123456', 'coach.mu@mail.com', 'coach', FALSE),
('COC00006', 'Pep Guardiola', '123456', 'coach.mc@mail.com', 'coach', FALSE),
('COC00007', 'Arne Slot', '123456', 'coach.liv@mail.com', 'coach', FALSE),
('COC00008', 'Enzo Maresca', '123456', 'coach.che@mail.com', 'coach', FALSE);

INSERT INTO coach (user_ID, preferred_formation, win_rate, team_ID) VALUES
('COC00001', '4-2-3-1', 65.50, 'TEAM0001'),
('COC00002', '4-3-3', 58.20, 'TEAM0002'),
('COC00003', '4-3-3', 52.30, 'TEAM0003'),
('COC00004', '3-5-2', 48.90, 'TEAM0004'),
('COC00005', '4-2-3-1', 55.40, 'TEAM0005'),
('COC00006', '4-3-3', 72.80, 'TEAM0006'),
('COC00007', '4-3-3', 68.10, 'TEAM0007'),
('COC00008', '4-2-3-1', 54.60, 'TEAM0008');

-- ============================================
-- MEDICAL STAFF (One per team - REQUIRED)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('MED00001', 'Dr. Ahmet Yılmaz', '123456', 'med.gs@mail.com', 'medical_staff', FALSE),
('MED00002', 'Dr. Mehmet Demir', '123456', 'med.fb@mail.com', 'medical_staff', FALSE),
('MED00003', 'Dr. Can Öztürk', '123456', 'med.bjk@mail.com', 'medical_staff', FALSE),
('MED00004', 'Dr. Ali Kaya', '123456', 'med.ts@mail.com', 'medical_staff', FALSE),
('MED00005', 'Dr. John Smith', '123456', 'med.mu@mail.com', 'medical_staff', FALSE),
('MED00006', 'Dr. David Brown', '123456', 'med.mc@mail.com', 'medical_staff', FALSE),
('MED00007', 'Dr. James Wilson', '123456', 'med.liv@mail.com', 'medical_staff', FALSE),
('MED00008', 'Dr. Michael Davis', '123456', 'med.che@mail.com', 'medical_staff', FALSE);

INSERT INTO medical_staff (user_ID, years_of_experience, specialization, team_ID) VALUES
('MED00001', 15, 'Sports Medicine', 'TEAM0001'),
('MED00002', 12, 'Orthopedics', 'TEAM0002'),
('MED00003', 10, 'Sports Medicine', 'TEAM0003'),
('MED00004', 8, 'Physical Therapy', 'TEAM0004'),
('MED00005', 18, 'Sports Medicine', 'TEAM0005'),
('MED00006', 14, 'Orthopedics', 'TEAM0006'),
('MED00007', 16, 'Sports Medicine', 'TEAM0007'),
('MED00008', 11, 'Physical Therapy', 'TEAM0008');

-- ============================================
-- REFEREES (3 per league)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('REF00001', 'Cüneyt Çakır', '123456', 'ref1@mail.com', 'referee', FALSE),
('REF00002', 'Halil Umut Meler', '123456', 'ref2@mail.com', 'referee', FALSE),
('REF00003', 'Atilla Karaoğlan', '123456', 'ref3@mail.com', 'referee', FALSE),
('REF00004', 'Michael Oliver', '123456', 'ref4@mail.com', 'referee', FALSE),
('REF00005', 'Anthony Taylor', '123456', 'ref5@mail.com', 'referee', FALSE),
('REF00006', 'Stuart Attwell', '123456', 'ref6@mail.com', 'referee', FALSE);

INSERT INTO referee (user_ID, licence_no, managed_matches, years_of_experience, league_ID) VALUES
('REF00001', 'TUR-001', 450, 22, 'LIG00001'),
('REF00002', 'TUR-002', 280, 15, 'LIG00001'),
('REF00003', 'TUR-003', 180, 10, 'LIG00001'),
('REF00004', 'ENG-001', 520, 18, 'LIG00002'),
('REF00005', 'ENG-002', 410, 16, 'LIG00002'),
('REF00006', 'ENG-003', 320, 12, 'LIG00002');

-- ============================================
-- PLAYERS - GALATASARAY (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00001', 'Fernando Muslera', '123456', 'muslera@mail.com', 'player', FALSE),
('PLY00002', 'Davinson Sánchez', '123456', 'sanchez@mail.com', 'player', FALSE),
('PLY00003', 'Abdülkerim Bardakcı', '123456', 'bardakci@mail.com', 'player', FALSE),
('PLY00004', 'Dries Mertens', '123456', 'mertens@mail.com', 'player', FALSE),
('PLY00005', 'Lucas Torreira', '123456', 'torreira@mail.com', 'player', FALSE),
('PLY00006', 'Kerem Aktürkoğlu', '123456', 'kerem@mail.com', 'player', FALSE),
('PLY00007', 'Mauro Icardi', '123456', 'icardi@mail.com', 'player', FALSE),
('PLY00008', 'Barış Alper Yılmaz', '123456', 'baris@mail.com', 'player', FALSE),
('PLY00009', 'Kaan Ayhan', '123456', 'kaan@mail.com', 'player', FALSE),
('PLY00010', 'Sergio Oliveira', '123456', 'oliveira@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00001', 'GK', 190, 85, 38, 'Uruguay', 2000000.00, 82.00),
('PLY00002', 'DF', 187, 82, 28, 'Colombia', 15000000.00, 83.00),
('PLY00003', 'DF', 186, 80, 29, 'Turkey', 12000000.00, 81.00),
('PLY00004', 'MF', 169, 61, 37, 'Belgium', 5000000.00, 82.00),
('PLY00005', 'MF', 168, 65, 28, 'Uruguay', 20000000.00, 84.00),
('PLY00006', 'FW', 175, 68, 25, 'Turkey', 25000000.00, 82.00),
('PLY00007', 'FW', 181, 75, 31, 'Argentina', 18000000.00, 85.00),
('PLY00008', 'FW', 176, 70, 24, 'Turkey', 15000000.00, 80.00),
('PLY00009', 'DF', 185, 78, 30, 'Turkey', 8000000.00, 79.00),
('PLY00010', 'MF', 180, 74, 32, 'Portugal', 10000000.00, 81.00);

-- ============================================
-- PLAYERS - FENERBAHÇE (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00011', 'Dominik Livakovic', '123456', 'livakovic@mail.com', 'player', FALSE),
('PLY00012', 'Çağlar Söyüncü', '123456', 'soyuncu@mail.com', 'player', FALSE),
('PLY00013', 'Ferdi Kadıoğlu', '123456', 'ferdi@mail.com', 'player', FALSE),
('PLY00014', 'İsmail Yüksek', '123456', 'ismail@mail.com', 'player', FALSE),
('PLY00015', 'Sebastian Szymanski', '123456', 'szymanski@mail.com', 'player', FALSE),
('PLY00016', 'Dusan Tadic', '123456', 'tadic@mail.com', 'player', FALSE),
('PLY00017', 'Edin Dzeko', '123456', 'dzeko@mail.com', 'player', FALSE),
('PLY00018', 'İrfan Can Kahveci', '123456', 'irfan@mail.com', 'player', FALSE),
('PLY00019', 'Bright Osayi-Samuel', '123456', 'osayi@mail.com', 'player', FALSE),
('PLY00020', 'Jayden Oosterwolde', '123456', 'oosterwolde@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00011', 'GK', 188, 82, 29, 'Croatia', 20000000.00, 85.00),
('PLY00012', 'DF', 189, 84, 28, 'Turkey', 22000000.00, 82.00),
('PLY00013', 'DF', 179, 73, 25, 'Turkey', 35000000.00, 84.00),
('PLY00014', 'MF', 177, 70, 24, 'Turkey', 12000000.00, 78.00),
('PLY00015', 'MF', 178, 72, 25, 'Poland', 25000000.00, 83.00),
('PLY00016', 'MF', 181, 75, 35, 'Serbia', 8000000.00, 83.00),
('PLY00017', 'FW', 193, 85, 38, 'Bosnia', 5000000.00, 82.00),
('PLY00018', 'MF', 177, 71, 29, 'Turkey', 15000000.00, 81.00),
('PLY00019', 'DF', 184, 77, 26, 'Nigeria', 18000000.00, 80.00),
('PLY00020', 'DF', 186, 79, 23, 'Netherlands', 14000000.00, 79.00);

-- ============================================
-- PLAYERS - BEŞİKTAŞ (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00021', 'Mert Günok', '123456', 'gunok@mail.com', 'player', FALSE),
('PLY00022', 'Tayyip Talha Sanuç', '123456', 'sanuc@mail.com', 'player', FALSE),
('PLY00023', 'Gabriel Paulista', '123456', 'paulista@mail.com', 'player', FALSE),
('PLY00024', 'Romain Saiss', '123456', 'saiss@mail.com', 'player', FALSE),
('PLY00025', 'Gedson Fernandes', '123456', 'gedson@mail.com', 'player', FALSE),
('PLY00026', 'Rachid Ghezzal', '123456', 'ghezzal@mail.com', 'player', FALSE),
('PLY00027', 'Ciro Immobile', '123456', 'immobile@mail.com', 'player', FALSE),
('PLY00028', 'Semih Kılıçsoy', '123456', 'semih@mail.com', 'player', FALSE),
('PLY00029', 'Arthur Masuaku', '123456', 'masuaku@mail.com', 'player', FALSE),
('PLY00030', 'Alex Oxlade-Chamberlain', '123456', 'oxlade@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00021', 'GK', 192, 88, 35, 'Turkey', 4000000.00, 80.00),
('PLY00022', 'DF', 183, 76, 23, 'Turkey', 8000000.00, 76.00),
('PLY00023', 'DF', 187, 82, 33, 'Brazil', 5000000.00, 79.00),
('PLY00024', 'DF', 188, 80, 34, 'Morocco', 4000000.00, 78.00),
('PLY00025', 'MF', 184, 76, 25, 'Portugal', 15000000.00, 79.00),
('PLY00026', 'MF', 180, 73, 32, 'Algeria', 6000000.00, 78.00),
('PLY00027', 'FW', 185, 78, 34, 'Italy', 8000000.00, 82.00),
('PLY00028', 'FW', 175, 68, 19, 'Turkey', 20000000.00, 77.00),
('PLY00029', 'DF', 178, 74, 30, 'DR Congo', 3000000.00, 75.00),
('PLY00030', 'MF', 180, 75, 31, 'England', 5000000.00, 76.00);

-- ============================================
-- PLAYERS - TRABZONSPOR (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00031', 'Uğurcan Çakır', '123456', 'ugurcan@mail.com', 'player', FALSE),
('PLY00032', 'Stefano Denswil', '123456', 'denswil@mail.com', 'player', FALSE),
('PLY00033', 'Rayyan Baniya', '123456', 'baniya@mail.com', 'player', FALSE),
('PLY00034', 'Okay Yokuşlu', '123456', 'okay@mail.com', 'player', FALSE),
('PLY00035', 'Enis Bardhi', '123456', 'bardhi@mail.com', 'player', FALSE),
('PLY00036', 'Anastasios Bakasetas', '123456', 'bakasetas@mail.com', 'player', FALSE),
('PLY00037', 'Paul Onuachu', '123456', 'onuachu@mail.com', 'player', FALSE),
('PLY00038', 'Trezeguet', '123456', 'trezeguet@mail.com', 'player', FALSE),
('PLY00039', 'Bruno Peres', '123456', 'peres@mail.com', 'player', FALSE),
('PLY00040', 'Dorukhan Toköz', '123456', 'dorukhan@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00031', 'GK', 191, 84, 28, 'Turkey', 25000000.00, 83.00),
('PLY00032', 'DF', 187, 80, 31, 'Netherlands', 3000000.00, 74.00),
('PLY00033', 'DF', 190, 83, 27, 'Qatar', 2000000.00, 73.00),
('PLY00034', 'MF', 186, 79, 30, 'Turkey', 5000000.00, 77.00),
('PLY00035', 'MF', 175, 68, 28, 'North Macedonia', 8000000.00, 78.00),
('PLY00036', 'MF', 182, 76, 31, 'Greece', 6000000.00, 77.00),
('PLY00037', 'FW', 201, 90, 30, 'Nigeria', 12000000.00, 78.00),
('PLY00038', 'FW', 179, 72, 30, 'Egypt', 7000000.00, 76.00),
('PLY00039', 'DF', 180, 75, 34, 'Brazil', 2000000.00, 73.00),
('PLY00040', 'MF', 183, 77, 28, 'Turkey', 5000000.00, 75.00);

-- ============================================
-- PLAYERS - MANCHESTER UNITED (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00041', 'André Onana', '123456', 'onana@mail.com', 'player', FALSE),
('PLY00042', 'Lisandro Martínez', '123456', 'martinez@mail.com', 'player', FALSE),
('PLY00043', 'Raphaël Varane', '123456', 'varane@mail.com', 'player', FALSE),
('PLY00044', 'Luke Shaw', '123456', 'shaw@mail.com', 'player', FALSE),
('PLY00045', 'Bruno Fernandes', '123456', 'bruno@mail.com', 'player', FALSE),
('PLY00046', 'Casemiro', '123456', 'casemiro@mail.com', 'player', FALSE),
('PLY00047', 'Marcus Rashford', '123456', 'rashford@mail.com', 'player', FALSE),
('PLY00048', 'Rasmus Højlund', '123456', 'hojlund@mail.com', 'player', FALSE),
('PLY00049', 'Antony', '123456', 'antony@mail.com', 'player', FALSE),
('PLY00050', 'Mason Mount', '123456', 'mount@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00041', 'GK', 190, 85, 28, 'Cameroon', 40000000.00, 84.00),
('PLY00042', 'DF', 175, 72, 26, 'Argentina', 55000000.00, 85.00),
('PLY00043', 'DF', 191, 84, 31, 'France', 25000000.00, 83.00),
('PLY00044', 'DF', 181, 75, 29, 'England', 30000000.00, 82.00),
('PLY00045', 'MF', 179, 69, 30, 'Portugal', 70000000.00, 88.00),
('PLY00046', 'MF', 185, 80, 32, 'Brazil', 20000000.00, 83.00),
('PLY00047', 'FW', 185, 70, 27, 'England', 75000000.00, 86.00),
('PLY00048', 'FW', 191, 83, 21, 'Denmark', 60000000.00, 82.00),
('PLY00049', 'FW', 176, 68, 24, 'Brazil', 35000000.00, 79.00),
('PLY00050', 'MF', 181, 72, 25, 'England', 40000000.00, 82.00);

-- ============================================
-- PLAYERS - MANCHESTER CITY (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00051', 'Ederson', '123456', 'ederson@mail.com', 'player', FALSE),
('PLY00052', 'Rúben Dias', '123456', 'dias@mail.com', 'player', FALSE),
('PLY00053', 'John Stones', '123456', 'stones@mail.com', 'player', FALSE),
('PLY00054', 'Kyle Walker', '123456', 'walker@mail.com', 'player', FALSE),
('PLY00055', 'Rodri', '123456', 'rodri@mail.com', 'player', FALSE),
('PLY00056', 'Kevin De Bruyne', '123456', 'debruyne@mail.com', 'player', FALSE),
('PLY00057', 'Phil Foden', '123456', 'foden@mail.com', 'player', FALSE),
('PLY00058', 'Erling Haaland', '123456', 'haaland@mail.com', 'player', FALSE),
('PLY00059', 'Bernardo Silva', '123456', 'bernardo@mail.com', 'player', FALSE),
('PLY00060', 'Jack Grealish', '123456', 'grealish@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00051', 'GK', 188, 86, 31, 'Brazil', 45000000.00, 88.00),
('PLY00052', 'DF', 187, 82, 27, 'Portugal', 75000000.00, 88.00),
('PLY00053', 'DF', 188, 80, 30, 'England', 45000000.00, 85.00),
('PLY00054', 'DF', 183, 76, 34, 'England', 15000000.00, 82.00),
('PLY00055', 'MF', 191, 82, 28, 'Spain', 120000000.00, 91.00),
('PLY00056', 'MF', 181, 70, 33, 'Belgium', 55000000.00, 90.00),
('PLY00057', 'MF', 171, 69, 24, 'England', 110000000.00, 88.00),
('PLY00058', 'FW', 194, 88, 24, 'Norway', 180000000.00, 92.00),
('PLY00059', 'MF', 173, 64, 30, 'Portugal', 70000000.00, 87.00),
('PLY00060', 'FW', 180, 76, 29, 'England', 55000000.00, 84.00);

-- ============================================
-- PLAYERS - LIVERPOOL (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00061', 'Alisson Becker', '123456', 'alisson@mail.com', 'player', FALSE),
('PLY00062', 'Virgil van Dijk', '123456', 'vandijk@mail.com', 'player', FALSE),
('PLY00063', 'Trent Alexander-Arnold', '123456', 'trent@mail.com', 'player', FALSE),
('PLY00064', 'Andrew Robertson', '123456', 'robertson@mail.com', 'player', FALSE),
('PLY00065', 'Alexis Mac Allister', '123456', 'macallister@mail.com', 'player', FALSE),
('PLY00066', 'Dominik Szoboszlai', '123456', 'szoboszlai@mail.com', 'player', FALSE),
('PLY00067', 'Mohamed Salah', '123456', 'salah@mail.com', 'player', FALSE),
('PLY00068', 'Darwin Núñez', '123456', 'nunez@mail.com', 'player', FALSE),
('PLY00069', 'Luis Díaz', '123456', 'diaz@mail.com', 'player', FALSE),
('PLY00070', 'Cody Gakpo', '123456', 'gakpo@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00061', 'GK', 191, 91, 32, 'Brazil', 40000000.00, 89.00),
('PLY00062', 'DF', 193, 92, 33, 'Netherlands', 40000000.00, 88.00),
('PLY00063', 'DF', 175, 69, 26, 'England', 80000000.00, 87.00),
('PLY00064', 'DF', 178, 74, 30, 'Scotland', 35000000.00, 85.00),
('PLY00065', 'MF', 176, 70, 25, 'Argentina', 90000000.00, 86.00),
('PLY00066', 'MF', 186, 76, 24, 'Hungary', 70000000.00, 84.00),
('PLY00067', 'FW', 175, 71, 32, 'Egypt', 80000000.00, 89.00),
('PLY00068', 'FW', 187, 81, 25, 'Uruguay', 70000000.00, 85.00),
('PLY00069', 'FW', 178, 72, 28, 'Colombia', 75000000.00, 86.00),
('PLY00070', 'FW', 189, 79, 25, 'Netherlands', 55000000.00, 83.00);

-- ============================================
-- PLAYERS - CHELSEA (10 players)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00071', 'Robert Sánchez', '123456', 'rsanchez@mail.com', 'player', FALSE),
('PLY00072', 'Reece James', '123456', 'reece@mail.com', 'player', FALSE),
('PLY00073', 'Wesley Fofana', '123456', 'fofana@mail.com', 'player', FALSE),
('PLY00074', 'Marc Cucurella', '123456', 'cucurella@mail.com', 'player', FALSE),
('PLY00075', 'Enzo Fernández', '123456', 'enzo@mail.com', 'player', FALSE),
('PLY00076', 'Moisés Caicedo', '123456', 'caicedo@mail.com', 'player', FALSE),
('PLY00077', 'Cole Palmer', '123456', 'palmer@mail.com', 'player', FALSE),
('PLY00078', 'Nicolas Jackson', '123456', 'jackson@mail.com', 'player', FALSE),
('PLY00079', 'Raheem Sterling', '123456', 'sterling@mail.com', 'player', FALSE),
('PLY00080', 'Noni Madueke', '123456', 'madueke@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00071', 'GK', 197, 92, 27, 'Spain', 25000000.00, 81.00),
('PLY00072', 'DF', 180, 75, 24, 'England', 55000000.00, 84.00),
('PLY00073', 'DF', 190, 84, 23, 'France', 65000000.00, 83.00),
('PLY00074', 'DF', 172, 66, 26, 'Spain', 30000000.00, 80.00),
('PLY00075', 'MF', 180, 73, 24, 'Argentina', 90000000.00, 86.00),
('PLY00076', 'MF', 180, 72, 23, 'Ecuador', 100000000.00, 85.00),
('PLY00077', 'MF', 188, 74, 22, 'England', 100000000.00, 86.00),
('PLY00078', 'FW', 183, 75, 23, 'Senegal', 60000000.00, 82.00),
('PLY00079', 'FW', 170, 69, 30, 'England', 30000000.00, 82.00),
('PLY00080', 'FW', 180, 72, 22, 'England', 40000000.00, 80.00);

-- ============================================
-- FREE AGENTS (10 players for market)
-- ============================================
INSERT INTO user (user_ID, user_name, password, email, role, is_deleted) VALUES
('PLY00081', 'Yusuf Yazıcı', '123456', 'yazici@mail.com', 'player', FALSE),
('PLY00082', 'Cenk Tosun', '123456', 'tosun@mail.com', 'player', FALSE),
('PLY00083', 'Arda Turan', '123456', 'ardaturan@mail.com', 'player', FALSE),
('PLY00084', 'Emre Can', '123456', 'emrecan@mail.com', 'player', FALSE),
('PLY00085', 'Hakan Çalhanoğlu', '123456', 'hakan@mail.com', 'player', FALSE),
('PLY00086', 'Jesse Lingard', '123456', 'lingard@mail.com', 'player', FALSE),
('PLY00087', 'Memphis Depay', '123456', 'depay@mail.com', 'player', FALSE),
('PLY00088', 'Dele Alli', '123456', 'alli@mail.com', 'player', FALSE),
('PLY00089', 'Wilfried Zaha', '123456', 'zaha@mail.com', 'player', FALSE),
('PLY00090', 'Adrien Rabiot', '123456', 'rabiot@mail.com', 'player', FALSE);

INSERT INTO player (user_ID, position, height, weight, age, nationality, market_value, overall_rating) VALUES
('PLY00081', 'MF', 180, 74, 27, 'Turkey', 12000000.00, 78.00),
('PLY00082', 'FW', 183, 79, 33, 'Turkey', 3000000.00, 74.00),
('PLY00083', 'MF', 177, 72, 37, 'Turkey', 500000.00, 65.00),
('PLY00084', 'MF', 186, 82, 30, 'Germany', 15000000.00, 80.00),
('PLY00085', 'MF', 178, 74, 31, 'Turkey', 35000000.00, 84.00),
('PLY00086', 'MF', 175, 68, 32, 'England', 5000000.00, 73.00),
('PLY00087', 'FW', 178, 78, 30, 'Netherlands', 12000000.00, 80.00),
('PLY00088', 'MF', 188, 75, 28, 'England', 8000000.00, 72.00),
('PLY00089', 'FW', 180, 74, 32, 'Ivory Coast', 10000000.00, 78.00),
('PLY00090', 'MF', 188, 79, 29, 'France', 25000000.00, 82.00);

-- ============================================
-- PLAYER CONTRACTS (All team players)
-- ============================================
-- Galatasaray contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00001', 'PLY00001', 'TEAM0001', 1, 500000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00002', 'PLY00002', 'TEAM0001', 4, 600000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00003', 'PLY00003', 'TEAM0001', 5, 400000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00004', 'PLY00004', 'TEAM0001', 10, 550000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00005', 'PLY00005', 'TEAM0001', 8, 600000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00006', 'PLY00006', 'TEAM0001', 11, 500000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00007', 'PLY00007', 'TEAM0001', 9, 700000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00008', 'PLY00008', 'TEAM0001', 7, 450000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00009', 'PLY00009', 'TEAM0001', 3, 350000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00010', 'PLY00010', 'TEAM0001', 6, 400000.00, '2025-01-01', '2026-06-30', TRUE);

-- Fenerbahçe contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00011', 'PLY00011', 'TEAM0002', 1, 600000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00012', 'PLY00012', 'TEAM0002', 4, 550000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00013', 'PLY00013', 'TEAM0002', 3, 650000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00014', 'PLY00014', 'TEAM0002', 6, 300000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00015', 'PLY00015', 'TEAM0002', 10, 550000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00016', 'PLY00016', 'TEAM0002', 7, 500000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00017', 'PLY00017', 'TEAM0002', 9, 650000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00018', 'PLY00018', 'TEAM0002', 8, 450000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00019', 'PLY00019', 'TEAM0002', 2, 400000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00020', 'PLY00020', 'TEAM0002', 5, 350000.00, '2025-01-01', '2028-06-30', TRUE);

-- Beşiktaş contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00021', 'PLY00021', 'TEAM0003', 1, 400000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00022', 'PLY00022', 'TEAM0003', 3, 300000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00023', 'PLY00023', 'TEAM0003', 4, 350000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00024', 'PLY00024', 'TEAM0003', 5, 300000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00025', 'PLY00025', 'TEAM0003', 6, 400000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00026', 'PLY00026', 'TEAM0003', 7, 350000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00027', 'PLY00027', 'TEAM0003', 9, 500000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00028', 'PLY00028', 'TEAM0003', 11, 300000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00029', 'PLY00029', 'TEAM0003', 2, 250000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00030', 'PLY00030', 'TEAM0003', 8, 280000.00, '2025-01-01', '2026-06-30', TRUE);

-- Trabzonspor contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00031', 'PLY00031', 'TEAM0004', 1, 450000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00032', 'PLY00032', 'TEAM0004', 4, 250000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00033', 'PLY00033', 'TEAM0004', 5, 200000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00034', 'PLY00034', 'TEAM0004', 6, 300000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00035', 'PLY00035', 'TEAM0004', 10, 350000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00036', 'PLY00036', 'TEAM0004', 7, 320000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00037', 'PLY00037', 'TEAM0004', 9, 400000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00038', 'PLY00038', 'TEAM0004', 11, 350000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00039', 'PLY00039', 'TEAM0004', 2, 180000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00040', 'PLY00040', 'TEAM0004', 8, 280000.00, '2025-01-01', '2027-06-30', TRUE);

-- Manchester United contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00041', 'PLY00041', 'TEAM0005', 1, 800000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00042', 'PLY00042', 'TEAM0005', 6, 900000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00043', 'PLY00043', 'TEAM0005', 4, 850000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00044', 'PLY00044', 'TEAM0005', 3, 750000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00045', 'PLY00045', 'TEAM0005', 8, 1200000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00046', 'PLY00046', 'TEAM0005', 18, 950000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00047', 'PLY00047', 'TEAM0005', 10, 1100000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00048', 'PLY00048', 'TEAM0005', 9, 850000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00049', 'PLY00049', 'TEAM0005', 7, 750000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00050', 'PLY00050', 'TEAM0005', 11, 700000.00, '2025-01-01', '2028-06-30', TRUE);

-- Manchester City contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00051', 'PLY00051', 'TEAM0006', 1, 900000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00052', 'PLY00052', 'TEAM0006', 3, 1100000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00053', 'PLY00053', 'TEAM0006', 5, 950000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00054', 'PLY00054', 'TEAM0006', 2, 750000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00055', 'PLY00055', 'TEAM0006', 16, 1500000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00056', 'PLY00056', 'TEAM0006', 17, 1400000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00057', 'PLY00057', 'TEAM0006', 47, 1200000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00058', 'PLY00058', 'TEAM0006', 9, 1800000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00059', 'PLY00059', 'TEAM0006', 20, 1000000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00060', 'PLY00060', 'TEAM0006', 10, 950000.00, '2025-01-01', '2027-06-30', TRUE);

-- Liverpool contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00061', 'PLY00061', 'TEAM0007', 1, 1000000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00062', 'PLY00062', 'TEAM0007', 4, 1100000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00063', 'PLY00063', 'TEAM0007', 66, 1050000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00064', 'PLY00064', 'TEAM0007', 26, 850000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00065', 'PLY00065', 'TEAM0007', 10, 1200000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00066', 'PLY00066', 'TEAM0007', 8, 950000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00067', 'PLY00067', 'TEAM0007', 11, 1400000.00, '2025-01-01', '2026-06-30', TRUE),
('CON00068', 'PLY00068', 'TEAM0007', 9, 1100000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00069', 'PLY00069', 'TEAM0007', 7, 1000000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00070', 'PLY00070', 'TEAM0007', 18, 800000.00, '2025-01-01', '2028-06-30', TRUE);

-- Chelsea contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, jersey_number, wage, contract_start_date, contract_end_date, is_active) VALUES
('CON00071', 'PLY00071', 'TEAM0008', 1, 700000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00072', 'PLY00072', 'TEAM0008', 24, 900000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00073', 'PLY00073', 'TEAM0008', 4, 850000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00074', 'PLY00074', 'TEAM0008', 3, 650000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00075', 'PLY00075', 'TEAM0008', 8, 1100000.00, '2025-01-01', '2028-06-30', TRUE),
('CON00076', 'PLY00076', 'TEAM0008', 25, 1050000.00, '2025-01-01', '2030-06-30', TRUE),
('CON00077', 'PLY00077', 'TEAM0008', 20, 1000000.00, '2025-01-01', '2030-06-30', TRUE),
('CON00078', 'PLY00078', 'TEAM0008', 9, 700000.00, '2025-01-01', '2029-06-30', TRUE),
('CON00079', 'PLY00079', 'TEAM0008', 7, 750000.00, '2025-01-01', '2027-06-30', TRUE),
('CON00080', 'PLY00080', 'TEAM0008', 11, 600000.00, '2025-01-01', '2029-06-30', TRUE);

-- ============================================
-- MARKET LISTINGS (Free agents in market)
-- ============================================
INSERT INTO market_listing (listing_ID, player_ID, seller_team_ID, asking_price, listed_date, is_active) VALUES
('MKT00001', 'PLY00081', NULL, 12000000.00, '2025-12-01', TRUE),
('MKT00002', 'PLY00082', NULL, 3000000.00, '2025-12-01', TRUE),
('MKT00003', 'PLY00083', NULL, 500000.00, '2025-12-01', TRUE),
('MKT00004', 'PLY00084', NULL, 15000000.00, '2025-12-01', TRUE),
('MKT00005', 'PLY00085', NULL, 35000000.00, '2025-12-01', TRUE),
('MKT00006', 'PLY00086', NULL, 5000000.00, '2025-12-01', TRUE),
('MKT00007', 'PLY00087', NULL, 12000000.00, '2025-12-01', TRUE),
('MKT00008', 'PLY00088', NULL, 8000000.00, '2025-12-01', TRUE),
('MKT00009', 'PLY00089', NULL, 10000000.00, '2025-12-01', TRUE),
('MKT00010', 'PLY00090', NULL, 25000000.00, '2025-12-01', TRUE);

-- ============================================
-- SUMMARY
-- ============================================
-- 2 Leagues (Turkey Super Lig, Premier League)
-- 8 Stadiums
-- 1 Admin
-- 8 Teams (4 per league)
-- 8 Coaches (1 per team - REQUIRED)
-- 8 Medical Staff (1 per team - REQUIRED)
-- 6 Referees (3 per league)
-- 80 Team Players (10 per team)
-- 10 Free Agents (in market)
-- All ready for testing!
