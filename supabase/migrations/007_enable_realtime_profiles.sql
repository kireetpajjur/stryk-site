-- Enable realtime for the profiles table so client subscriptions receive updates
alter publication supabase_realtime add table public.profiles;
