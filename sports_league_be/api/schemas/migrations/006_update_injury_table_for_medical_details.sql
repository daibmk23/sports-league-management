-- Migration: Update injury table to support medical details tracking
-- 1. Make injury_type nullable (referee doesn't set it)
-- 2. Add medical_details_filled column to track if medical staff has filled details

-- Make injury_type nullable
ALTER TABLE injury MODIFY COLUMN injury_type VARCHAR(100) NULL COMMENT 'Type of injury: Muscle Strain, Fracture, etc. NULL until medical staff fills it.';

-- Make severity nullable (calculated when medical staff fills details)
ALTER TABLE injury MODIFY COLUMN severity ENUM('minor', 'moderate', 'serious', 'severe', 'critical') NULL 
    COMMENT 'minor=1-3 days, moderate=4-7 days, serious=8-14 days, severe=15-30 days, critical=30+ days';

-- Add column to track if medical staff has filled in the details
ALTER TABLE injury ADD COLUMN medical_details_filled BOOLEAN NOT NULL DEFAULT FALSE 
    COMMENT 'TRUE when medical staff has filled in injury_type and recovery details' 
    AFTER status;

-- Update existing records: if they have injury_type set, mark as filled
UPDATE injury SET medical_details_filled = TRUE WHERE injury_type IS NOT NULL;
