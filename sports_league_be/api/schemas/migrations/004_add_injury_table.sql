-- Migration: Add injury table for tracking player injuries with details
-- This table stores injury history with severity levels based on recovery days

CREATE TABLE IF NOT EXISTS injury (
    injury_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    
    -- Injury details
    injury_type VARCHAR(100) NULL COMMENT 'Type of injury: Muscle Strain, Fracture, etc. NULL until medical staff fills it.',
    injury_description TEXT COMMENT 'Additional notes about the injury',
    severity ENUM('minor', 'moderate', 'serious', 'severe', 'critical') NULL 
        COMMENT 'minor=1-3 days, moderate=4-7 days, serious=8-14 days, severe=15-30 days, critical=30+ days',
    
    -- Injury date (when injury occurred)
    injury_day INT NOT NULL,
    injury_month INT NOT NULL,
    injury_year INT NOT NULL,
    
    -- Expected recovery date (calculated from injury date + recovery days)
    recovery_day INT NOT NULL,
    recovery_month INT NOT NULL,
    recovery_year INT NOT NULL,
    recovery_days INT NOT NULL COMMENT 'Total days for recovery',
    
    -- Optional: match where injury occurred (if from a match)
    match_ID VARCHAR(20) NULL COMMENT 'Match where injury occurred, if applicable',
    recorded_by_referee_ID VARCHAR(20) NULL COMMENT 'Referee who recorded injury during match',
    
    -- Medical staff who processed/recorded this injury
    medical_staff_ID VARCHAR(20) NULL COMMENT 'Medical staff who recorded or processed the injury',
    
    -- Status
    status ENUM('active', 'recovered') DEFAULT 'active' COMMENT 'active = still injured, recovered = healed',
    
    -- Track if medical staff has filled in details
    medical_details_filled BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'TRUE when medical staff has filled in injury_type and recovery details',
    
    -- Actual recovery date (set when player is marked as recovered)
    actual_recovery_day INT NULL,
    actual_recovery_month INT NULL,
    actual_recovery_year INT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (match_ID) REFERENCES `match`(match_ID) ON DELETE SET NULL,
    FOREIGN KEY (recorded_by_referee_ID) REFERENCES referee(referee_ID) ON DELETE SET NULL,
    FOREIGN KEY (medical_staff_ID) REFERENCES medical_staff(medical_staff_ID) ON DELETE SET NULL,
    
    INDEX idx_player_status (player_ID, status),
    INDEX idx_team_status (team_ID, status),
    INDEX idx_injury_date (injury_year, injury_month, injury_day),
    INDEX idx_recovery_date (recovery_year, recovery_month, recovery_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
COMMENT='Tracks player injuries with severity levels and recovery tracking';

-- Add injury_ID to id_sequences if not exists
INSERT IGNORE INTO id_sequences (name, next_val) VALUES ('injury_ID', 1);
