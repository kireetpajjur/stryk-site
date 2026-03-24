-- Profiles table (auto-created on signup)
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  display_name text,
  career_rating integer default 0,
  career_breakdown jsonb default '{"accuracy":50,"volume":50,"conditioning":50,"comboFlow":50,"defense":50}'::jsonb,
  total_rounds integer default 0,
  total_training_sessions integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = user_id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = user_id);

-- Rounds table
create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in ('sparring', 'bag', 'padwork')),
  status text not null default 'uploading' check (status in ('uploading', 'processing', 'completed', 'failed')),
  video_path text,
  duration_seconds integer,
  analysis jsonb,
  rating integer,
  rating_breakdown jsonb,
  training_session_id uuid,
  created_at timestamptz default now()
);

alter table public.rounds enable row level security;
create policy "Users can view own rounds" on public.rounds for select using (auth.uid() = user_id);
create policy "Users can insert own rounds" on public.rounds for insert with check (auth.uid() = user_id);
create policy "Users can update own rounds" on public.rounds for update using (auth.uid() = user_id);

-- Training sessions table
create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  mode text not null check (mode in ('combo', 'tempo', 'defense')),
  duration_seconds integer not null,
  difficulty integer default 1,
  round_id uuid references public.rounds(id),
  created_at timestamptz default now()
);

alter table public.training_sessions enable row level security;
create policy "Users can view own sessions" on public.training_sessions for select using (auth.uid() = user_id);
create policy "Users can insert own sessions" on public.training_sessions for insert with check (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Update timestamp trigger
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.update_updated_at();

-- Storage bucket for videos (500MB limit for 2-min training recordings)
insert into storage.buckets (id, name, public, file_size_limit)
values ('videos', 'videos', false, 524288000);

-- Storage RLS: users can only access their own folder
create policy "Users can upload own videos"
  on storage.objects for insert
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can view own videos"
  on storage.objects for select
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can delete own videos"
  on storage.objects for delete
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
