alter table public.profiles enable row level security;
alter table public.runs enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;
alter table public.challenge_completions enable row level security;
alter table public.rewards enable row level security;
alter table public.likes enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;

-- Profiles
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select to authenticated using (true);
create policy "Users update own profile"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- Runs
create policy "Public runs readable"
  on public.runs for select to authenticated
  using (is_public = true or user_id = auth.uid());
create policy "Users insert own runs"
  on public.runs for insert to authenticated with check (user_id = auth.uid());
create policy "Users update own runs"
  on public.runs for update to authenticated using (user_id = auth.uid());
create policy "Users delete own runs"
  on public.runs for delete to authenticated using (user_id = auth.uid());

-- Challenges (read-only for users)
create policy "Active challenges readable"
  on public.challenges for select to authenticated using (true);

-- Participants
create policy "Participants readable"
  on public.challenge_participants for select to authenticated using (true);
create policy "Users join challenges"
  on public.challenge_participants for insert to authenticated
  with check (user_id = auth.uid());
create policy "Users update own participation"
  on public.challenge_participants for update to authenticated
  using (user_id = auth.uid());

-- Completions
create policy "Completions readable"
  on public.challenge_completions for select to authenticated using (true);
create policy "Users insert own completions"
  on public.challenge_completions for insert to authenticated
  with check (user_id = auth.uid());

-- Rewards
create policy "Users read own rewards"
  on public.rewards for select to authenticated using (user_id = auth.uid());
create policy "Users insert own rewards"
  on public.rewards for insert to authenticated with check (user_id = auth.uid());
create policy "Partner redeem via service role only"
  on public.rewards for update to authenticated
  using (user_id = auth.uid());

-- Likes
create policy "Likes readable"
  on public.likes for select to authenticated using (true);
create policy "Users like runs"
  on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "Users unlike"
  on public.likes for delete to authenticated using (user_id = auth.uid());

-- Badges
create policy "Badges readable"
  on public.badges for select to authenticated using (true);
create policy "User badges readable"
  on public.user_badges for select to authenticated using (true);
create policy "Users receive badges"
  on public.user_badges for insert to authenticated with check (user_id = auth.uid());

-- Server-side run sanity checks
create or replace function public.validate_run_before_insert()
returns trigger
language plpgsql
as $$
declare
  avg_speed numeric;
  point_count integer;
begin
  point_count := coalesce(jsonb_array_length(new.gps_points), 0);
  if point_count < 8 then
    raise exception 'Too few GPS points';
  end if;
  if new.distance_meters < 200 then
    raise exception 'Distance too short';
  end if;
  avg_speed := new.distance_meters / greatest(new.duration_seconds, 1);
  if avg_speed > 6.5 then
    raise exception 'Impossible average speed';
  end if;
  if avg_speed < 1.2 and new.distance_meters > 1000 then
    raise exception 'Average speed too slow for running';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_run_insert on public.runs;
create trigger validate_run_insert
  before insert on public.runs
  for each row execute procedure public.validate_run_before_insert();

-- Redeem reward (partner / admin callable via RPC with service role preferred)
create or replace function public.redeem_reward(p_code text)
returns public.rewards
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.rewards;
begin
  select * into r from public.rewards where code = p_code for update;
  if not found then
    raise exception 'Reward not found';
  end if;
  if r.is_redeemed then
    raise exception 'Reward already redeemed';
  end if;
  if r.expires_at < now() then
    raise exception 'Reward expired';
  end if;
  update public.rewards
    set is_redeemed = true, redeemed_at = now()
    where id = r.id
    returning * into r;
  return r;
end;
$$;

grant execute on function public.redeem_reward(text) to authenticated;
