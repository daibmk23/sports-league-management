-- =====================================================
-- TRIGGERS FOR AUTOMATIC TRAINING ATTENDANCE
-- =====================================================
-- This file must be executed after init.sql
-- It uses DELIMITER which only works via MySQL client

-- Drop trigger if exists (for re-creation on restart)
DROP TRIGGER IF EXISTS trg_check_training_deadlines;

DELIMITER / /

-- Trigger: Check training deadlines when system date advances
-- When admin advances the day (updates app_state), this trigger:
-- 1. Marks invited players as no_response + attended=false if deadline passed
-- 2. Marks accepted players as attended=true when training day passes
-- 3. Marks declined players as attended=false
-- 4. Updates training status to 'completed'
CREATE TRIGGER trg_check_training_deadlines
AFTER UPDATE ON app_state
FOR EACH ROW
BEGIN
    -- Mark no_response for trainings where deadline passed without response
    -- Deadline: Training day (inclusive) - if player hasn't responded by training day, they miss it
    UPDATE training_participation tp
    INNER JOIN training t ON tp.training_ID = t.training_ID
    SET tp.status = 'no_response', tp.attended = FALSE
    WHERE tp.status = 'invited'
      AND t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
    
    -- Mark attended=true for accepted invitations when training day passes
    UPDATE training_participation tp
    INNER JOIN training t ON tp.training_ID = t.training_ID
    SET tp.attended = TRUE
    WHERE tp.status = 'accepted'
      AND tp.attended IS NULL
      AND t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
    
    -- Mark declined invitations as not attended
    UPDATE training_participation tp
    INNER JOIN training t ON tp.training_ID = t.training_ID
    SET tp.attended = FALSE
    WHERE tp.status = 'declined'
      AND tp.attended IS NULL
      AND t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
    
    -- Mark training as completed when training day passes
    UPDATE training t
    SET t.status = 'completed'
    WHERE t.status = 'scheduled'
      AND (t.training_year < NEW.current_year
           OR (t.training_year = NEW.current_year AND t.training_month < NEW.current_month)
           OR (t.training_year = NEW.current_year AND t.training_month = NEW.current_month 
               AND t.training_day <= NEW.current_day));
END//

DELIMITER;