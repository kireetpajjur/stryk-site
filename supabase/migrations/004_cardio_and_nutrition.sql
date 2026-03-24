-- ============================================================================
-- 004_cardio_and_nutrition.sql
-- Adds: cardio training mode, nutrition tables
-- ============================================================================

-- 1. Expand training_sessions.mode CHECK to include 'cardio'
ALTER TABLE public.training_sessions DROP CONSTRAINT IF EXISTS training_sessions_mode_check;
ALTER TABLE public.training_sessions
  ADD CONSTRAINT training_sessions_mode_check
  CHECK (mode IN ('combo', 'tempo', 'defense', 'cardio'));

-- 2. Add cardio-specific columns to training_sessions
ALTER TABLE public.training_sessions
  ADD COLUMN IF NOT EXISTS activity_type text,
  ADD COLUMN IF NOT EXISTS manual_entry boolean DEFAULT false;

-- 3. Add progressive ratings to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cardio_conditioning_rating numeric DEFAULT 50,
  ADD COLUMN IF NOT EXISTS combo_offense_rating numeric DEFAULT 50,
  ADD COLUMN IF NOT EXISTS tempo_endurance_rating numeric DEFAULT 50;

-- ============================================================================
-- NUTRITION TABLES
-- ============================================================================

-- 4. nutrition_profiles table
CREATE TABLE IF NOT EXISTS public.nutrition_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  weight_kg numeric,
  height_cm numeric,
  age integer,
  gender text CHECK (gender IN ('male', 'female', 'other')),
  goal text CHECK (goal IN ('maintain', 'cut', 'bulk')) DEFAULT 'maintain',
  activity_level text CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')) DEFAULT 'active',
  daily_calorie_target integer,
  daily_protein_target integer,
  daily_carb_target integer,
  daily_fat_target integer,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.nutrition_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own nutrition profile"
  ON public.nutrition_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own nutrition profile"
  ON public.nutrition_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own nutrition profile"
  ON public.nutrition_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_nutrition_profiles_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS nutrition_profiles_updated_at ON public.nutrition_profiles;
CREATE TRIGGER nutrition_profiles_updated_at
  BEFORE UPDATE ON public.nutrition_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_nutrition_profiles_updated_at();

-- 5. meal_logs table
CREATE TABLE IF NOT EXISTS public.meal_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  food_name text NOT NULL,
  calories integer NOT NULL DEFAULT 0,
  protein_g numeric NOT NULL DEFAULT 0,
  carbs_g numeric NOT NULL DEFAULT 0,
  fat_g numeric NOT NULL DEFAULT 0,
  serving_size text,
  api_food_id text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.meal_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own meal logs"
  ON public.meal_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meal logs"
  ON public.meal_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own meal logs"
  ON public.meal_logs FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS meal_logs_user_date_idx ON public.meal_logs (user_id, date);
