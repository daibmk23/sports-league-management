SET FOREIGN_KEY_CHECKS=0;
ALTER TABLE league DROP CHECK league_chk_2;
ALTER TABLE league DROP CHECK league_chk_3;
ALTER TABLE league DROP CHECK league_chk_4;
ALTER TABLE league DROP COLUMN start_day, DROP COLUMN start_month, DROP COLUMN start_year, DROP COLUMN end_day, DROP COLUMN end_month, DROP COLUMN end_year;
SET FOREIGN_KEY_CHECKS=1;

-- Make league columns allow NULL for dates just in case
ALTER TABLE league MODIFY COLUMN current_day INT DEFAULT NULL, MODIFY COLUMN current_month INT DEFAULT NULL, MODIFY COLUMN current_year INT DEFAULT NULL;