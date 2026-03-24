-- Add stance and frequency fields to profiles (collected during onboarding)
alter table public.profiles
  add column if not exists onboarding_stance text,
  add column if not exists onboarding_frequency text;
