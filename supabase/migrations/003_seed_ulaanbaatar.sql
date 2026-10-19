insert into public.badges (name, description) values
  ('Cold Morning Finisher', 'Completed Cold Morning 5K'),
  ('Weekend Warrior', 'Completed Weekend 10K'),
  ('Weekly Grinder', 'Completed Weekly 25K'),
  ('Streak Starter', 'Completed 3-Day Streak'),
  ('Sub-30 Club', 'Completed Sub-30 5K'),
  ('City Explorer', 'Completed City Explorer 50K')
on conflict (name) do nothing;

insert into public.challenges (
  title, description, challenge_type,
  required_distance_meters, required_run_count,
  required_max_duration_seconds, required_max_average_pace_seconds_per_km,
  start_date, end_date,
  reward_title, reward_description, discount_percent,
  partner_name, max_participants, is_active, filter_tag
) values
(
  'Cold Morning 5K',
  'Run 5 km in one activity and unlock 10% off coffee in Ulaanbaatar.',
  'single_distance', 5000, 1, null, null,
  now() - interval '2 days', now() + interval '12 days',
  '10% off coffee', 'Show QR at UB Roast for 10% off any drink.', 10,
  'UB Roast', 500, true, '5K'
),
(
  'Weekend 10K',
  'Run 10 km in one activity. Redeem a free protein shake.',
  'single_distance', 10000, 1, null, null,
  now() - interval '1 day', now() + interval '10 days',
  'Free protein shake', 'One free shake at Stride Fuel.', null,
  'Stride Fuel', 300, true, '10K'
),
(
  'Weekly 25K',
  'Run 25 km total in 7 days around Ulaanbaatar.',
  'total_distance', 25000, null, null, null,
  now() - interval '1 day', now() + interval '6 days',
  '15% off running gear', '15% off one purchase at Step Mongol.', 15,
  'Step Mongol', 400, true, 'Half Marathon'
),
(
  '3-Day Streak',
  'Run on 3 consecutive days. Any distance counts.',
  'streak', null, 3, null, null,
  now() - interval '1 day', now() + interval '14 days',
  'Free smoothie', 'One free smoothie at Green Bowl UB.', null,
  'Green Bowl UB', 600, true, 'Streak'
),
(
  'Sub-30 5K',
  'Run 5 km in under 30 minutes in a single activity.',
  'pace', 5000, 1, 1800, 360,
  now() - interval '2 days', now() + interval '20 days',
  'Free gym day pass', 'One-day pass at Nomad Fitness.', null,
  'Nomad Fitness', 250, true, '5K'
),
(
  'City Explorer 50K',
  'Run 50 km total in 30 days and explore the city.',
  'total_distance', 50000, null, null, null,
  now() - interval '5 days', now() + interval '25 days',
  '20% off local sportswear', '20% off one purchase at Altai Outfit.', 20,
  'Altai Outfit', 800, true, 'Half Marathon'
);
