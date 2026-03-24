-- Add fighter position columns for sparring video analysis
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS fighter_position text;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS fighter_description text;
