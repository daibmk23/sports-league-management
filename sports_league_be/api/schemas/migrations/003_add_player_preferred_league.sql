-- Migration: Add preferred_league_ID to player table
ALTER TABLE player
ADD COLUMN preferred_league_ID VARCHAR(20) NULL AFTER market_value;

ALTER TABLE player
ADD CONSTRAINT fk_player_preferred_league
FOREIGN KEY (preferred_league_ID) REFERENCES league(league_ID);
