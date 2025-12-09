DELETE FROM `match` WHERE league_ID='LIG00001';
UPDATE league
SET is_started=FALSE, current_day = start_day, current_month = start_month, current_year = start_year, current_week = 0
WHERE league_ID='LIG00001';
