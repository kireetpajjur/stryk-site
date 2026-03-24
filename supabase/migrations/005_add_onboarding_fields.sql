-- Add onboarding tracking fields to profiles
alter table public.profiles
  add column if not exists onboarding_completed boolean default false,
  add column if not exists onboarding_experience text,
  add column if not exists onboarding_training_style text,
  add column if not exists onboarding_goal text;
