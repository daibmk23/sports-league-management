-- Rollback for 20251209_move_season.sql
-- This attempt will re-add the removed `start_*` and `end_*` columns to `league` and
-- populate them from the latest `season` row for each league when possible.

SET FOREIGN_KEY_CHECKS=0;

-- Recreate the columns with sensible defaults
ALTER TABLE league 
  ADD COLUMN IF NOT EXISTS start_day INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS start_month INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS start_year INT NOT NULL DEFAULT 2025,
  ADD COLUMN IF NOT EXISTS end_day INT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS end_month INT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS end_year INT DEFAULT NULL;

-- Populate league start/end from latest season rows where available
UPDATE league l
SET
  start_day = (SELECT s.start_day FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1),
  start_month = (SELECT s.start_month FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1),
  start_year = (SELECT s.start_year FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1),
  end_day = (SELECT s.end_day FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1),
  end_month = (SELECT s.end_month FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1),
  end_year = (SELECT s.end_year FROM season s WHERE s.league_ID = l.league_ID ORDER BY s.created_at DESC LIMIT 1)
;

-- Re-add basic CHECK constraints (names chosen to match previous ones)
ALTER TABLE league ADD CONSTRAINT league_chk_2 CHECK ((start_day > 0 AND start_day <= 31));
ALTER TABLE league ADD CONSTRAINT league_chk_3 CHECK ((start_month > 0 AND start_month <= 12));
ALTER TABLE league ADD CONSTRAINT league_chk_4 CHECK ((start_year > 2000));

SET FOREIGN_KEY_CHECKS=1;
