-- =====================================================
-- SPORTS LEAGUE MANAGEMENT SYSTEM - SEED DATA
-- Test data for development and testing
-- =====================================================

-- =====================================================
-- ADMIN USER
-- =====================================================
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_ADM001', 'admin@league.com', '123456', 'System Admin', 'admin');

-- =====================================================
-- LEAGUES (2 leagues for testing)
-- =====================================================
INSERT INTO league (league_ID, name, country, season_budget_increase, created_day, created_month, created_year) VALUES
('LIG001', 'Premier League', 'England', 2000000.00, 10, 1, 2025),
('LIG002', 'La Liga', 'Spain', 1500000.00, 10, 1, 2025);

-- =====================================================
-- SEASONS (One pending season per league)
-- =====================================================
INSERT INTO season (season_ID, league_ID, season_number, is_started, is_finished) VALUES
('SEA_LIG001_1', 'LIG001', 1, FALSE, FALSE),
('SEA_LIG002_1', 'LIG002', 1, FALSE, FALSE);

-- =====================================================
-- TEAMS (4 teams per league = 8 total)
-- =====================================================
-- Premier League Teams
INSERT INTO team (team_ID, league_ID, name, budget, stadium_name, stadium_city, stadium_capacity) VALUES
('TEAM001', 'LIG001', 'Manchester United', 150000000.00, 'Old Trafford', 'Manchester', 74879),
('TEAM002', 'LIG001', 'Liverpool', 140000000.00, 'Anfield', 'Liverpool', 61276),
('TEAM003', 'LIG001', 'Chelsea', 130000000.00, 'Stamford Bridge', 'London', 40853),
('TEAM004', 'LIG001', 'Arsenal', 120000000.00, 'Emirates Stadium', 'London', 60704);

-- La Liga Teams
INSERT INTO team (team_ID, league_ID, name, budget, stadium_name, stadium_city, stadium_capacity) VALUES
('TEAM005', 'LIG002', 'Real Madrid', 200000000.00, 'Santiago Bernabeu', 'Madrid', 81044),
('TEAM006', 'LIG002', 'Barcelona', 180000000.00, 'Camp Nou', 'Barcelona', 99354),
('TEAM007', 'LIG002', 'Atletico Madrid', 100000000.00, 'Wanda Metropolitano', 'Madrid', 68456),
('TEAM008', 'LIG002', 'Sevilla', 80000000.00, 'Ramon Sanchez Pizjuan', 'Sevilla', 43883);

-- =====================================================
-- COACHES (1 per team = 8 total)
-- =====================================================
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_COA001', 'coach.manu@league.com', '123456', 'Erik ten Hag', 'coach'),
('USR_COA002', 'coach.liverpool@league.com', '123456', 'Jurgen Klopp', 'coach'),
('USR_COA003', 'coach.chelsea@league.com', '123456', 'Mauricio Pochettino', 'coach'),
('USR_COA004', 'coach.arsenal@league.com', '123456', 'Mikel Arteta', 'coach'),
('USR_COA005', 'coach.madrid@league.com', '123456', 'Carlo Ancelotti', 'coach'),
('USR_COA006', 'coach.barca@league.com', '123456', 'Xavi Hernandez', 'coach'),
('USR_COA007', 'coach.atleti@league.com', '123456', 'Diego Simeone', 'coach'),
('USR_COA008', 'coach.sevilla@league.com', '123456', 'Jose Luis Mendilibar', 'coach');

INSERT INTO coach (coach_ID, user_ID, team_ID, years_of_experience) VALUES
('COA001', 'USR_COA001', 'TEAM001', 10),
('COA002', 'USR_COA002', 'TEAM002', 15),
('COA003', 'USR_COA003', 'TEAM003', 12),
('COA004', 'USR_COA004', 'TEAM004', 8),
('COA005', 'USR_COA005', 'TEAM005', 25),
('COA006', 'USR_COA006', 'TEAM006', 5),
('COA007', 'USR_COA007', 'TEAM007', 20),
('COA008', 'USR_COA008', 'TEAM008', 18);

-- =====================================================
-- MEDICAL STAFF (1 per team = 8 total)
-- =====================================================
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_MED001', 'med.manu@league.com', '123456', 'Dr. Steve McNally', 'medical_staff'),
('USR_MED002', 'med.liverpool@league.com', '123456', 'Dr. Andrew Massey', 'medical_staff'),
('USR_MED003', 'med.chelsea@league.com', '123456', 'Dr. Paco Biosca', 'medical_staff'),
('USR_MED004', 'med.arsenal@league.com', '123456', 'Dr. Gary ODriscoll', 'medical_staff'),
('USR_MED005', 'med.madrid@league.com', '123456', 'Dr. Jesus Olmo', 'medical_staff'),
('USR_MED006', 'med.barca@league.com', '123456', 'Dr. Ricard Pruna', 'medical_staff'),
('USR_MED007', 'med.atleti@league.com', '123456', 'Dr. Oscar Celada', 'medical_staff'),
('USR_MED008', 'med.sevilla@league.com', '123456', 'Dr. Antonio Martinez', 'medical_staff');

INSERT INTO medical_staff (medical_staff_ID, user_ID, team_ID, specialization, years_of_experience) VALUES
('MED001', 'USR_MED001', 'TEAM001', 'Sports Medicine', 15),
('MED002', 'USR_MED002', 'TEAM002', 'Sports Medicine', 12),
('MED003', 'USR_MED003', 'TEAM003', 'Orthopedics', 18),
('MED004', 'USR_MED004', 'TEAM004', 'Sports Medicine', 14),
('MED005', 'USR_MED005', 'TEAM005', 'Physiotherapy', 20),
('MED006', 'USR_MED006', 'TEAM006', 'Sports Medicine', 16),
('MED007', 'USR_MED007', 'TEAM007', 'Orthopedics', 10),
('MED008', 'USR_MED008', 'TEAM008', 'Sports Medicine', 11);

-- =====================================================
-- REFEREES (2 per league = 4 total, minimum for 4 teams)
-- =====================================================
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_REF001', 'ref.oliver@league.com', '123456', 'Michael Oliver', 'referee'),
('USR_REF002', 'ref.taylor@league.com', '123456', 'Anthony Taylor', 'referee'),
('USR_REF003', 'ref.lahoz@league.com', '123456', 'Mateu Lahoz', 'referee'),
('USR_REF004', 'ref.hernandez@league.com', '123456', 'Jesus Gil Manzano', 'referee');

INSERT INTO referee (referee_ID, user_ID, league_ID, licence_no, years_of_experience) VALUES
('REF001', 'USR_REF001', 'LIG001', 'ENG-001', 15),
('REF002', 'USR_REF002', 'LIG001', 'ENG-002', 12),
('REF003', 'USR_REF003', 'LIG002', 'ESP-001', 18),
('REF004', 'USR_REF004', 'LIG002', 'ESP-002', 14);

-- =====================================================
-- PLAYERS (6 per team = 48 total, minimum required to start season)
-- =====================================================
-- Manchester United Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY001', 'rashford@league.com', '123456', 'Marcus Rashford', 'player'),
('USR_PLY002', 'bruno@league.com', '123456', 'Bruno Fernandes', 'player'),
('USR_PLY003', 'casemiro@league.com', '123456', 'Casemiro', 'player'),
('USR_PLY004', 'martinez@league.com', '123456', 'Lisandro Martinez', 'player'),
('USR_PLY005', 'onana@league.com', '123456', 'Andre Onana', 'player'),
('USR_PLY006', 'garnacho@league.com', '123456', 'Alejandro Garnacho', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY001', 'USR_PLY001', 'TEAM001', 'Forward', 10, 'England', 26, 80000000.00),
('PLY002', 'USR_PLY002', 'TEAM001', 'Midfielder', 8, 'Portugal', 29, 70000000.00),
('PLY003', 'USR_PLY003', 'TEAM001', 'Midfielder', 18, 'Brazil', 31, 30000000.00),
('PLY004', 'USR_PLY004', 'TEAM001', 'Defender', 6, 'Argentina', 25, 50000000.00),
('PLY005', 'USR_PLY005', 'TEAM001', 'Goalkeeper', 24, 'Cameroon', 27, 40000000.00),
('PLY006', 'USR_PLY006', 'TEAM001', 'Forward', 17, 'Argentina', 19, 50000000.00);

-- Liverpool Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY007', 'salah@league.com', '123456', 'Mohamed Salah', 'player'),
('USR_PLY008', 'nunez@league.com', '123456', 'Darwin Nunez', 'player'),
('USR_PLY009', 'macallister@league.com', '123456', 'Alexis Mac Allister', 'player'),
('USR_PLY010', 'vandijk@league.com', '123456', 'Virgil van Dijk', 'player'),
('USR_PLY011', 'alisson@league.com', '123456', 'Alisson Becker', 'player'),
('USR_PLY012', 'szoboszlai@league.com', '123456', 'Dominik Szoboszlai', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY007', 'USR_PLY007', 'TEAM002', 'Forward', 11, 'Egypt', 31, 90000000.00),
('PLY008', 'USR_PLY008', 'TEAM002', 'Forward', 9, 'Uruguay', 24, 70000000.00),
('PLY009', 'USR_PLY009', 'TEAM002', 'Midfielder', 10, 'Argentina', 24, 60000000.00),
('PLY010', 'USR_PLY010', 'TEAM002', 'Defender', 4, 'Netherlands', 32, 50000000.00),
('PLY011', 'USR_PLY011', 'TEAM002', 'Goalkeeper', 1, 'Brazil', 31, 40000000.00),
('PLY012', 'USR_PLY012', 'TEAM002', 'Midfielder', 8, 'Hungary', 23, 60000000.00);

-- Chelsea Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY013', 'palmer@league.com', '123456', 'Cole Palmer', 'player'),
('USR_PLY014', 'jackson@league.com', '123456', 'Nicolas Jackson', 'player'),
('USR_PLY015', 'caicedo@league.com', '123456', 'Moises Caicedo', 'player'),
('USR_PLY016', 'silva@league.com', '123456', 'Thiago Silva', 'player'),
('USR_PLY017', 'sanchez@league.com', '123456', 'Robert Sanchez', 'player'),
('USR_PLY018', 'mudryk@league.com', '123456', 'Mykhailo Mudryk', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY013', 'USR_PLY013', 'TEAM003', 'Midfielder', 20, 'England', 21, 80000000.00),
('PLY014', 'USR_PLY014', 'TEAM003', 'Forward', 15, 'Senegal', 22, 50000000.00),
('PLY015', 'USR_PLY015', 'TEAM003', 'Midfielder', 25, 'Ecuador', 22, 75000000.00),
('PLY016', 'USR_PLY016', 'TEAM003', 'Defender', 6, 'Brazil', 39, 15000000.00),
('PLY017', 'USR_PLY017', 'TEAM003', 'Goalkeeper', 1, 'Spain', 26, 30000000.00),
('PLY018', 'USR_PLY018', 'TEAM003', 'Forward', 10, 'Ukraine', 23, 40000000.00);

-- Arsenal Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY019', 'saka@league.com', '123456', 'Bukayo Saka', 'player'),
('USR_PLY020', 'odegaard@league.com', '123456', 'Martin Odegaard', 'player'),
('USR_PLY021', 'rice@league.com', '123456', 'Declan Rice', 'player'),
('USR_PLY022', 'saliba@league.com', '123456', 'William Saliba', 'player'),
('USR_PLY023', 'raya@league.com', '123456', 'David Raya', 'player'),
('USR_PLY024', 'havertz@league.com', '123456', 'Kai Havertz', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY019', 'USR_PLY019', 'TEAM004', 'Forward', 7, 'England', 22, 120000000.00),
('PLY020', 'USR_PLY020', 'TEAM004', 'Midfielder', 8, 'Norway', 25, 100000000.00),
('PLY021', 'USR_PLY021', 'TEAM004', 'Midfielder', 41, 'England', 25, 100000000.00),
('PLY022', 'USR_PLY022', 'TEAM004', 'Defender', 2, 'France', 22, 90000000.00),
('PLY023', 'USR_PLY023', 'TEAM004', 'Goalkeeper', 22, 'Spain', 28, 35000000.00),
('PLY024', 'USR_PLY024', 'TEAM004', 'Forward', 29, 'Germany', 24, 65000000.00);

-- Real Madrid Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY025', 'vinicius@league.com', '123456', 'Vinicius Junior', 'player'),
('USR_PLY026', 'bellingham@league.com', '123456', 'Jude Bellingham', 'player'),
('USR_PLY027', 'valverde@league.com', '123456', 'Federico Valverde', 'player'),
('USR_PLY028', 'rudiger@league.com', '123456', 'Antonio Rudiger', 'player'),
('USR_PLY029', 'courtois@league.com', '123456', 'Thibaut Courtois', 'player'),
('USR_PLY030', 'rodrygo@league.com', '123456', 'Rodrygo', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY025', 'USR_PLY025', 'TEAM005', 'Forward', 7, 'Brazil', 23, 150000000.00),
('PLY026', 'USR_PLY026', 'TEAM005', 'Midfielder', 5, 'England', 20, 180000000.00),
('PLY027', 'USR_PLY027', 'TEAM005', 'Midfielder', 15, 'Uruguay', 25, 100000000.00),
('PLY028', 'USR_PLY028', 'TEAM005', 'Defender', 22, 'Germany', 30, 40000000.00),
('PLY029', 'USR_PLY029', 'TEAM005', 'Goalkeeper', 1, 'Belgium', 31, 50000000.00),
('PLY030', 'USR_PLY030', 'TEAM005', 'Forward', 11, 'Brazil', 23, 100000000.00);

-- Barcelona Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY031', 'pedri@league.com', '123456', 'Pedri', 'player'),
('USR_PLY032', 'gavi@league.com', '123456', 'Gavi', 'player'),
('USR_PLY033', 'araujo@league.com', '123456', 'Ronald Araujo', 'player'),
('USR_PLY034', 'ter_stegen@league.com', '123456', 'Marc-Andre ter Stegen', 'player'),
('USR_PLY035', 'raphinha@league.com', '123456', 'Raphinha', 'player'),
('USR_PLY036', 'lamine@league.com', '123456', 'Lamine Yamal', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY031', 'USR_PLY031', 'TEAM006', 'Midfielder', 8, 'Spain', 21, 100000000.00),
('PLY032', 'USR_PLY032', 'TEAM006', 'Midfielder', 6, 'Spain', 19, 90000000.00),
('PLY033', 'USR_PLY033', 'TEAM006', 'Defender', 4, 'Uruguay', 24, 80000000.00),
('PLY034', 'USR_PLY034', 'TEAM006', 'Goalkeeper', 1, 'Germany', 31, 35000000.00),
('PLY035', 'USR_PLY035', 'TEAM006', 'Forward', 11, 'Brazil', 27, 70000000.00),
('PLY036', 'USR_PLY036', 'TEAM006', 'Forward', 19, 'Spain', 16, 90000000.00);

-- Atletico Madrid Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY037', 'griezmann@league.com', '123456', 'Antoine Griezmann', 'player'),
('USR_PLY038', 'morata@league.com', '123456', 'Alvaro Morata', 'player'),
('USR_PLY039', 'koke@league.com', '123456', 'Koke', 'player'),
('USR_PLY040', 'gimenez@league.com', '123456', 'Jose Gimenez', 'player'),
('USR_PLY041', 'oblak@league.com', '123456', 'Jan Oblak', 'player'),
('USR_PLY042', 'llorente@league.com', '123456', 'Marcos Llorente', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY037', 'USR_PLY037', 'TEAM007', 'Forward', 7, 'France', 32, 30000000.00),
('PLY038', 'USR_PLY038', 'TEAM007', 'Forward', 9, 'Spain', 31, 20000000.00),
('PLY039', 'USR_PLY039', 'TEAM007', 'Midfielder', 6, 'Spain', 31, 25000000.00),
('PLY040', 'USR_PLY040', 'TEAM007', 'Defender', 2, 'Uruguay', 28, 35000000.00),
('PLY041', 'USR_PLY041', 'TEAM007', 'Goalkeeper', 13, 'Slovenia', 31, 30000000.00),
('PLY042', 'USR_PLY042', 'TEAM007', 'Midfielder', 14, 'Spain', 28, 40000000.00);

-- Sevilla Players
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY043', 'ocampos@league.com', '123456', 'Lucas Ocampos', 'player'),
('USR_PLY044', 'rakitic@league.com', '123456', 'Ivan Rakitic', 'player'),
('USR_PLY045', 'diego_carlos@league.com', '123456', 'Diego Carlos', 'player'),
('USR_PLY046', 'bono@league.com', '123456', 'Yassine Bounou', 'player'),
('USR_PLY047', 'lamela@league.com', '123456', 'Erik Lamela', 'player'),
('USR_PLY048', 'navas@league.com', '123456', 'Jesus Navas', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY043', 'USR_PLY043', 'TEAM008', 'Forward', 5, 'Argentina', 29, 15000000.00),
('PLY044', 'USR_PLY044', 'TEAM008', 'Midfielder', 10, 'Croatia', 35, 5000000.00),
('PLY045', 'USR_PLY045', 'TEAM008', 'Defender', 3, 'Brazil', 30, 25000000.00),
('PLY046', 'USR_PLY046', 'TEAM008', 'Goalkeeper', 13, 'Morocco', 32, 15000000.00),
('PLY047', 'USR_PLY047', 'TEAM008', 'Forward', 11, 'Argentina', 31, 10000000.00),
('PLY048', 'USR_PLY048', 'TEAM008', 'Defender', 16, 'Spain', 38, 3000000.00);

-- =====================================================
-- FREE AGENT PLAYERS (No team, for transfer testing)
-- =====================================================
INSERT INTO user (user_ID, email, password_hash, user_name, role) VALUES
('USR_PLY049', 'freeagent1@league.com', '123456', 'Free Agent One', 'player'),
('USR_PLY050', 'freeagent2@league.com', '123456', 'Free Agent Two', 'player');

INSERT INTO player (player_ID, user_ID, team_ID, position, jersey_number, nationality, age, market_value) VALUES
('PLY049', 'USR_PLY049', NULL, 'Forward', NULL, 'England', 25, 5000000.00),
('PLY050', 'USR_PLY050', NULL, 'Midfielder', NULL, 'Spain', 27, 8000000.00);

-- =====================================================
-- PLAYER CONTRACTS (Active contracts for all team players)
-- =====================================================
-- Manchester United Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON001', 'PLY001', 'TEAM001', 1, 7, 2024, 30, 6, 2028, 250000.00, TRUE),
('CON002', 'PLY002', 'TEAM001', 1, 7, 2023, 30, 6, 2027, 200000.00, TRUE),
('CON003', 'PLY003', 'TEAM001', 1, 7, 2022, 30, 6, 2026, 150000.00, TRUE),
('CON004', 'PLY004', 'TEAM001', 1, 7, 2022, 30, 6, 2027, 120000.00, TRUE),
('CON005', 'PLY005', 'TEAM001', 1, 7, 2023, 30, 6, 2028, 100000.00, TRUE),
('CON006', 'PLY006', 'TEAM001', 1, 7, 2023, 30, 6, 2028, 80000.00, TRUE);

-- Liverpool Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON007', 'PLY007', 'TEAM002', 1, 7, 2023, 30, 6, 2026, 350000.00, TRUE),
('CON008', 'PLY008', 'TEAM002', 1, 7, 2022, 30, 6, 2028, 180000.00, TRUE),
('CON009', 'PLY009', 'TEAM002', 1, 7, 2023, 30, 6, 2028, 150000.00, TRUE),
('CON010', 'PLY010', 'TEAM002', 1, 7, 2022, 30, 6, 2025, 220000.00, TRUE),
('CON011', 'PLY011', 'TEAM002', 1, 7, 2022, 30, 6, 2027, 150000.00, TRUE),
('CON012', 'PLY012', 'TEAM002', 1, 7, 2023, 30, 6, 2028, 120000.00, TRUE);

-- Chelsea Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON013', 'PLY013', 'TEAM003', 1, 7, 2023, 30, 6, 2030, 200000.00, TRUE),
('CON014', 'PLY014', 'TEAM003', 1, 7, 2023, 30, 6, 2029, 100000.00, TRUE),
('CON015', 'PLY015', 'TEAM003', 1, 7, 2023, 30, 6, 2031, 180000.00, TRUE),
('CON016', 'PLY016', 'TEAM003', 1, 7, 2022, 30, 6, 2025, 120000.00, TRUE),
('CON017', 'PLY017', 'TEAM003', 1, 7, 2023, 30, 6, 2030, 100000.00, TRUE),
('CON018', 'PLY018', 'TEAM003', 1, 7, 2023, 30, 6, 2030, 150000.00, TRUE);

-- Arsenal Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON019', 'PLY019', 'TEAM004', 1, 7, 2023, 30, 6, 2027, 300000.00, TRUE),
('CON020', 'PLY020', 'TEAM004', 1, 7, 2023, 30, 6, 2028, 250000.00, TRUE),
('CON021', 'PLY021', 'TEAM004', 1, 7, 2023, 30, 6, 2028, 250000.00, TRUE),
('CON022', 'PLY022', 'TEAM004', 1, 7, 2023, 30, 6, 2027, 200000.00, TRUE),
('CON023', 'PLY023', 'TEAM004', 1, 7, 2023, 30, 6, 2027, 100000.00, TRUE),
('CON024', 'PLY024', 'TEAM004', 1, 7, 2023, 30, 6, 2028, 150000.00, TRUE);

-- Real Madrid Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON025', 'PLY025', 'TEAM005', 1, 7, 2023, 30, 6, 2027, 400000.00, TRUE),
('CON026', 'PLY026', 'TEAM005', 1, 7, 2023, 30, 6, 2029, 350000.00, TRUE),
('CON027', 'PLY027', 'TEAM005', 1, 7, 2022, 30, 6, 2027, 200000.00, TRUE),
('CON028', 'PLY028', 'TEAM005', 1, 7, 2022, 30, 6, 2026, 180000.00, TRUE),
('CON029', 'PLY029', 'TEAM005', 1, 7, 2022, 30, 6, 2026, 200000.00, TRUE),
('CON030', 'PLY030', 'TEAM005', 1, 7, 2023, 30, 6, 2028, 180000.00, TRUE);

-- Barcelona Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON031', 'PLY031', 'TEAM006', 1, 7, 2022, 30, 6, 2026, 200000.00, TRUE),
('CON032', 'PLY032', 'TEAM006', 1, 7, 2022, 30, 6, 2026, 150000.00, TRUE),
('CON033', 'PLY033', 'TEAM006', 1, 7, 2022, 30, 6, 2026, 180000.00, TRUE),
('CON034', 'PLY034', 'TEAM006', 1, 7, 2022, 30, 6, 2025, 180000.00, TRUE),
('CON035', 'PLY035', 'TEAM006', 1, 7, 2022, 30, 6, 2027, 150000.00, TRUE),
('CON036', 'PLY036', 'TEAM006', 1, 7, 2023, 30, 6, 2030, 100000.00, TRUE);

-- Atletico Madrid Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON037', 'PLY037', 'TEAM007', 1, 7, 2023, 30, 6, 2026, 250000.00, TRUE),
('CON038', 'PLY038', 'TEAM007', 1, 7, 2022, 30, 6, 2025, 150000.00, TRUE),
('CON039', 'PLY039', 'TEAM007', 1, 7, 2022, 30, 6, 2025, 140000.00, TRUE),
('CON040', 'PLY040', 'TEAM007', 1, 7, 2022, 30, 6, 2026, 120000.00, TRUE),
('CON041', 'PLY041', 'TEAM007', 1, 7, 2022, 30, 6, 2028, 180000.00, TRUE),
('CON042', 'PLY042', 'TEAM007', 1, 7, 2022, 30, 6, 2027, 120000.00, TRUE);

-- Sevilla Contracts
INSERT INTO player_contract (contract_ID, player_ID, team_ID, start_day, start_month, start_year, end_day, end_month, end_year, wage, is_active) VALUES
('CON043', 'PLY043', 'TEAM008', 1, 7, 2022, 30, 6, 2025, 80000.00, TRUE),
('CON044', 'PLY044', 'TEAM008', 1, 7, 2022, 30, 6, 2025, 60000.00, TRUE),
('CON045', 'PLY045', 'TEAM008', 1, 7, 2022, 30, 6, 2026, 90000.00, TRUE),
('CON046', 'PLY046', 'TEAM008', 1, 7, 2022, 30, 6, 2026, 80000.00, TRUE),
('CON047', 'PLY047', 'TEAM008', 1, 7, 2022, 30, 6, 2025, 70000.00, TRUE),
('CON048', 'PLY048', 'TEAM008', 1, 7, 2022, 30, 6, 2025, 40000.00, TRUE);

-- =====================================================
-- FREE AGENT MARKET LISTINGS
-- =====================================================
INSERT INTO market_listing (listing_ID, player_ID, listing_type, listed_by_team_ID, asking_price, is_active, listed_day, listed_month, listed_year) VALUES
('LST001', 'PLY049', 'free_agent', NULL, 5000000.00, TRUE, 10, 1, 2025),
('LST002', 'PLY050', 'free_agent', NULL, 8000000.00, TRUE, 10, 1, 2025);
