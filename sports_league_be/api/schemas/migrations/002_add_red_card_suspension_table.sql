-- Migration: Add red_card_suspension table for tracking red card bans
-- This table tracks which player got red card in which match and which match they're banned from

CREATE TABLE IF NOT EXISTS red_card_suspension (
    suspension_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    red_card_match_ID VARCHAR(20) NOT NULL COMMENT 'Match where player received red card',
    referee_ID VARCHAR(20) NOT NULL COMMENT 'Referee who gave the red card',
    red_card_event_ID VARCHAR(20) NOT NULL COMMENT 'The match_event record of the red card',
    suspended_for_match_ID VARCHAR(20) NOT NULL COMMENT 'Match player is banned from (team next match)',
    status ENUM('active', 'served') DEFAULT 'active' COMMENT 'active = ban not served yet, served = ban completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (player_ID) REFERENCES player(player_ID) ON DELETE CASCADE,
    FOREIGN KEY (team_ID) REFERENCES team(team_ID) ON DELETE CASCADE,
    FOREIGN KEY (red_card_match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    FOREIGN KEY (referee_ID) REFERENCES referee(referee_ID) ON DELETE CASCADE,
    FOREIGN KEY (red_card_event_ID) REFERENCES match_event(event_ID) ON DELETE CASCADE,
    FOREIGN KEY (suspended_for_match_ID) REFERENCES `match`(match_ID) ON DELETE CASCADE,
    
    INDEX idx_player_status (player_ID, status),
    INDEX idx_suspended_match (suspended_for_match_ID, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Tracks red card suspensions - which match player got red card and which match they are banned from';
