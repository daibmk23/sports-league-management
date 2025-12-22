-- Migration: Add clearance_request table for coach to request early player clearance
-- Coaches can request medical staff to clear injured players for specific matches

CREATE TABLE IF NOT EXISTS clearance_request (
    request_ID VARCHAR(20) PRIMARY KEY,
    
    -- Who is requesting
    coach_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    
    -- Which player and for which match
    player_ID VARCHAR(20) NOT NULL,
    match_ID VARCHAR(20) NOT NULL,
    
    -- Related injury (optional, for reference)
    injury_ID VARCHAR(20) NULL,
    
    -- Request details
    reason TEXT COMMENT 'Why the coach wants this player cleared',
    
    -- Request date
    request_day INT NOT NULL,
    request_month INT NOT NULL,
    request_year INT NOT NULL,
    
    -- Status: pending, approved, denied, auto_denied (expired)
    status ENUM('pending', 'approved', 'denied', 'auto_denied') DEFAULT 'pending',
    
    -- Response from medical staff
    medical_staff_ID VARCHAR(20) NULL COMMENT 'Medical staff who processed the request',
    response_notes TEXT COMMENT 'Notes from medical staff',
    response_day INT NULL,
    response_month INT NULL,
    response_year INT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (coach_ID) REFERENCES coach(coach_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (injury_ID) REFERENCES injury(injury_ID) ON DELETE SET NULL,
    FOREIGN KEY (medical_staff_ID) REFERENCES medical_staff(medical_staff_ID) ON DELETE SET NULL,
    
    -- One request per player per match
    UNIQUE KEY unique_player_match (player_ID, match_ID),
    
    INDEX idx_team_status (team_ID, status),
    INDEX idx_match (match_ID),
    INDEX idx_status_date (status, request_year, request_month, request_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Add sequence for clearance request IDs
INSERT IGNORE INTO id_sequences (name, next_val) VALUES ('clearance_request_ID', 1);
