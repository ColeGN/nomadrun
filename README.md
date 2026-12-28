# NomadRun

Running-only fitness rewards & community app for **Ulaanbaatar, Mongolia**.

- Built-in GPS run tracker for pace / single-run / streak challenges
- Apple Health / Health Connect for steps + walking/running km challenges (progress starts at **0** on join)
- Local challenges → partner rewards with single-use QR codes
- Community feed, leaderboard, Instagram Story share cards

Stack: **Expo · Expo Router · TypeScript · Clerk · Supabase · NativeWind · Zustand · Reanimated · Mapbox · Location · HealthKit · ViewShot · QR**

## Quick start

```bash
cd MobileApp
cp .env.example .env
pnpm install
npx expo start -c
```

### Demo mode (no backend)

If `.env` has no real Supabase keys, the app runs in **demo mode**:

1. Open app → **Continue in demo mode**
2. Complete onboarding + location prompt
3. Browse challenges, start a GPS run, unlock rewards locally

### Live Supabase

1. Create a Supabase project
2. Set in `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
EXPO_PUBLIC_APP_URL=https://nomadrun.mn
```

3. Run SQL in order:

- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_rls_policies.sql`
- `supabase/migrations/003_seed_ulaanbaatar.sql`

4. Enable Email auth in Supabase Auth settings.

## Permissions

| Platform | Permission | Why |
|----------|------------|-----|
| iOS | When In Use + Always location | Foreground + locked-screen GPS |
| iOS | Background Modes → Location | Continue tracking when suspended |
| iOS | HealthKit (steps + distance) | Health-backed challenges from join |
| Android | Fine / Background location + FGS | Background run tracking |
| Android | Health Connect (steps + distance) | Health-backed challenges from join |
| Both | Photos (optional) | Run photo attachments |

**Background GPS** works best on a **development build** (`npx expo prebuild` / EAS). Expo Go has limited background location support; the app falls back to foreground watching.

## Core user loop

1. Sign up / onboarding  
2. Join a challenge (Health challenges start at 0)  
3. GPS run **or** walk with Health sync for steps/km challenges  
4. Review summary → save (local first)  
5. Challenge engine verifies progress → unlocks reward QR  
6. Share Story card / browse community  

## Anti-cheat (client + SQL)

- Minimum GPS points and distance  
- Reject impossible average speeds  
- Reject walking-speed “runs” over 1 km  
- Duplicate start/distance detection  
- One completion row per challenge (`unique (challenge_id, user_id)`)  
- DB trigger `validate_run_before_insert`  

## Partner redemption

Partners can redeem via SQL/RPC:

```sql
select * from redeem_reward('NR-5K-XXXXXXXX');
```

Or tap **Mark redeemed (partner demo)** on the reward screen in demo mode.

## Project map

```
app/               Expo Router screens
components/        UI + Challenge/Reward/Map/Share cards
stores/            Zustand auth, run tracking, challenges
lib/               geo, anti-cheat, challenge engine, supabase, storage
supabase/migrations
```

## Testing checklist

- [ ] Demo onboarding without Supabase  
- [ ] Join Cold Morning 5K  
- [ ] Start Easy Run, pause/resume, stop → summary  
- [ ] Save run → reward / completion message  
- [ ] Rewards wallet QR visible  
- [ ] Share card capture  
- [ ] Community like + leaderboard tabs  
- [ ] With Supabase: signup/login + seed challenges  

## Notes

- Running only — no walk/cycle/gym modes  
- Runs persist locally (`AsyncStorage`) before cloud sync  
- Unfinished active runs snapshot to survive relaunch  
# nomadrun
