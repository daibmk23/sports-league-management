-- Migration: Add suspended players columns to match table
-- Date: 2025-12-15
-- Description: Adds home_suspended_players and away_suspended_players columns 
--              to track which players are suspended for each specific match

ALTER TABLE sports_league.`match` 
ADD COLUMN IF NOT EXISTS home_suspended_players TEXT DEFAULT NULL 
    COMMENT 'Comma-separated player IDs suspended for home team in this match';

ALTER TABLE sports_league.`match` 
ADD COLUMN IF NOT EXISTS away_suspended_players TEXT DEFAULT NULL 
    COMMENT 'Comma-separated player IDs suspended for away team in this match';
