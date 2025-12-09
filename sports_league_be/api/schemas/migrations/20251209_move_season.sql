-- Migration: Move season start/end and transfer flags into `season` table
-- Date: 2025-12-09
-- Purpose: Remove start/end columns from `league`, ensure `season` has suitable column sizes,
-- and prepare DB for season-scoped flags and global `app_state` usage.

SET FOREIGN_KEY_CHECKS=0;

-- Drop CHECK constraints that reference columns we will remove (names may vary)
ALTER TABLE league DROP CHECK IF EXISTS league_chk_2;
ALTER TABLE league DROP CHECK IF EXISTS league_chk_3;
ALTER TABLE league DROP CHECK IF EXISTS league_chk_4;

-- Remove season-start and end columns from league
ALTER TABLE league 
    DROP COLUMN IF EXISTS start_day,
    DROP COLUMN IF EXISTS start_month,
    DROP COLUMN IF EXISTS start_year,
    DROP COLUMN IF EXISTS end_day,
    DROP COLUMN IF EXISTS end_month,
    DROP COLUMN IF EXISTS end_year;

-- Allow league current_* to be NULL (we centralize system date in app_state)
ALTER TABLE league 
    MODIFY COLUMN current_day INT DEFAULT NULL,
    MODIFY COLUMN current_month INT DEFAULT NULL,
    MODIFY COLUMN current_year INT DEFAULT NULL;

-- Ensure season_id is large enough for our naming convention
ALTER TABLE season MODIFY COLUMN season_ID VARCHAR(32) NOT NULL;

SET FOREIGN_KEY_CHECKS=1;

-- Note: seed files should insert season rows and initialize app_state separately.
