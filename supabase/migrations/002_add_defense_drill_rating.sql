-- Add defense_drill_rating to profiles for progressive defense drill tracking
-- Default 50 (baseline). Updated incrementally after each defense drill session.
alter table public.profiles
  add column defense_drill_rating numeric default 50;
