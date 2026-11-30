# Life Quest — Build Plan

This plan takes the project from an empty repo to the Life Quest MVP on your phone, then through the
two later phases in the product design's roadmap.

**Inputs:** _Life Quest — Product Design_ (`designs/Life-Quest-Product-Design.pdf`, the product doc),
the seven screen designs (`designs/life-quest-1-home.png` … `life-quest-7-settings.png`), the launcher
icons in `logos/`, and the architecture of the Cupping coffee rater (`c:\Development\cupping-coffee-rater`),
which this app copies.

**Starting point.** An empty git repo with only `designs/`, `logos/`, `CLAUDE.md` and
`markdown/AGENTS.md`. The GitHub repo is `rageagainsttheMS/LifeQuest` (public), with `origin` set and
no commits yet.

**Finish line for the MVP.** Every MVP item in the roadmap works offline on your Android phone, from
a `preview` build made with EAS. You then use it daily for two weeks before Phase 2 starts, as the
product doc asks.

| Roadmap item                                | Phase | Built in |
| ------------------------------------------- | ----- | -------- |
| Custom activities, texts (+ follow-ups)     | MVP   | M3       |
| Daily check-in reminder                     | MVP   | M8       |
| Daily check-in                              | MVP   | M5       |
| Quest Board basics                          | MVP   | M6       |
| XP and levels                               | MVP   | M2, M5   |
| Check-in streak                             | MVP   | M2, M7   |
| Holiday mode (one of the five core features) | MVP   | M8       |
| Suggestions on Home (added 30 Nov 2026)     | MVP   | M7       |
| Backup and restore                          | MVP   | M8       |
| Clean streaks, activity streaks             | 2     | M11      |
| Combos, comeback bonus                      | 2     | M10      |
| Daily ratings                               | 2     | M10      |
| Bounties and boss fights                    | 2     | M12      |
| Streak shields                              | 2     | M11      |
| Achievements                                | 2     | M13      |
| Weekly quests                               | 3     | M15      |
| Heatmap and XP graphs (Stats screen)        | 3     | M14      |
| Home-screen widget                          | 3     | M19      |
| Titles and themes                           | 3     | M16      |
| Random message pools, category defaults     | 3     | M17      |
| Back-fill and snooze                        | 3     | M18      |

**Out of scope everywhere:** accounts, sign-in, a server, sync between devices, social features, preset
habits, ads and analytics. The product doc says "No account. Data stays on the phone." Don't add a
network call the person didn't ask for (for example a backup they chose to share).

---

## How to work through this plan

- **One milestone at a time, in order.** M1 and M2 are the base everything else builds on.
- **One branch and PR per task** (`feat/m5-check-in-popup`, etc.), squash-merged once CI is green. Per
  `CLAUDE.md`, Claude never commits, pushes or merges without asking: it stops, proposes a commit
  message and waits.
- **TDD on rules.** For every task marked 🧪, write the failing Jest test first, then the code, then
  refactor. Game rules live in `src/domain/` and the database layer in `src/db/`. Both are tested
  without a phone.
- **Check on the phone** before merging any screen work: `npx expo start --dev-client`.
- **Rebuild the dev client** (`eas build --profile development --platform android` or
  `npx expo run:android`) whenever a task adds a package with native code or changes `app.config.ts`
  plugins. Those tasks are marked 🔧.
- **No design, no screen.** Several screens have no design yet (listed in M0). Per `CLAUDE.md`, stop and
  ask before building one. Don't make a design up.
- **Record decisions** in `markdown/decisions.md`, one short dated entry each, as Cupping does.

Each milestone ends with a **Done when** check.

---

## Technical design

Life Quest copies Cupping's architecture and drops its backend. Cupping's Supabase (Postgres, RLS,
Edge Functions, Storage, Auth) becomes one on-device SQLite database. Everything else carries over:
the stack, the folder layout, the split between logic and screens, the copy file, the theme tokens,
the testing approach and the delivery tooling.

### Stack (from Cupping, same versions)

Check `cupping-coffee-rater/package.json` for current versions, and follow `AGENTS.md`: read the
versioned Expo docs before using any Expo API.

| Area             | Cupping                                    | Life Quest                                                       |
| ---------------- | ------------------------------------------ | ---------------------------------------------------------------- |
| App              | Expo SDK 58, React Native, strict TS       | Same                                                             |
| Navigation       | Expo Router, typed routes, React Compiler  | Same                                                             |
| Data access      | TanStack Query over Supabase RPCs          | TanStack Query over local SQLite repositories                    |
| Database         | Supabase Postgres + migrations + pgTAP     | `expo-sqlite` + numbered migrations + Jest tests                 |
| Business rules   | SQL views/functions + `src/domain/`        | `src/domain/` only (pure TypeScript)                             |
| Forms            | React Hook Form + Zod                      | Same                                                             |
| Sheets           | `@gorhom/bottom-sheet`                     | Same (Edit activity is a bottom sheet in the design)             |
| Animation        | `react-native-reanimated`                  | Same (level-up and celebration)                                  |
| Fonts            | `@expo-google-fonts` (Fraunces, Manrope)   | `@expo-google-fonts/nunito` (rounded sans in the designs; M0)    |
| Local prefs      | AsyncStorage                               | SQLite `settings` table (so backups include it)                  |
| Notifications    | none                                       | `expo-notifications`                                             |
| Backup           | none                                       | `expo-file-system`, `expo-sharing`, `expo-document-picker`       |
| Crash reports    | Sentry                                     | Not included by default (M0)                                     |
| Auth, Supabase   | yes                                        | **None**                                                         |
| Build and ship   | EAS Build, `eas.json` profiles             | Same profiles; Android only                                      |
| CI               | GitHub Actions `app` + `database` jobs     | `app` job only (database tests are Jest)                         |

### Folder layout

Same shape as Cupping's `src/`:

```
src/
  app/                       Expo Router routes only (they wire data into views)
    _layout.tsx              providers, fonts, splash, stage guard
    index.tsx                redirect by stage
    (onboarding)/            first launch: name, check-in time, activities, habit
    (tabs)/_layout.tsx       custom tab bar: Home · Check-in · Activities · Quests
    (tabs)/home.tsx
    (tabs)/activities.tsx
    (tabs)/quests.tsx
    check-in/                full-screen modal stack: activities → quests → summary
    activity/[id].tsx        activity history
    stats.tsx                "Looking back" (from Home)
    settings.tsx             (from Home)
  components/                shared UI: Button, Screen, Text, Chip, Card, ProgressRing, Stepper, …
  domain/                    pure rules, no React, no SQLite: xp, levels, streaks, dates, quests, …
  db/                        SQLite: client, migrations, repositories, backup
  features/<area>/           views, hooks and pure helpers per area:
                             home, check-in, activities, quests, stats, settings,
                             onboarding, notifications, backup
  lib/
    copy/en.ts               every user-facing string
    theme/                   tokens, ThemeProvider, contrast helpers
    query.ts                 TanStack Query client and keys
```

**Rules copied from Cupping:**

- **Routes only wire data.** A route file calls hooks and passes props to a `features/<area>/…View.tsx`
  that draws everything from props, so views are tested with React Native Testing Library and no
  database (Cupping's `SavedView`, `CafeView`).
- **`src/domain/` holds rules and types only:** no React, no SQLite, no user-facing text. Every
  tunable number is in `domain/limits.ts`, with a comment saying where it is used.
- **All user-facing text is in `src/lib/copy/en.ts`.** Copy Cupping's ESLint `no-restricted-syntax`
  rule, which fails on JSX text and literal `label`/`title`/`placeholder`/`accessibilityLabel` props in
  `src/app` and `src/components`. Text you write yourself (activity names, messages, questions, quest
  names) is data in the database, not copy.
- **Hooks own the queries.** Each feature has `useX()` hooks over TanStack Query with exported query
  keys, mutations that invalidate the right keys, and optimistic updates where the UI needs them
  (Cupping's `useSavedCafes`/`useSetSaved`).

### Data layer (replaces Supabase)

- `src/db/client.ts` opens `lifequest.db` with `expo-sqlite`, turns on `PRAGMA foreign_keys = ON` and
  WAL, and runs migrations before the splash screen hides.
- **A small `Db` interface** (`run`, `get`, `all`, `transaction`) sits between the repositories and
  SQLite. In the app it wraps `expo-sqlite`. In Jest it wraps `better-sqlite3` (dev dependency, Node
  only) on an in-memory database. This is how Cupping tested its Edge Functions without Deno: the
  logic takes its store as a parameter. Every repository test runs the real migrations on a fresh
  in-memory database, so the SQL is tested too.
- **Migrations** are numbered files in `src/db/migrations/` (`0001_core.ts`, …), each exporting SQL.
  The runner applies the missing ones in one transaction and records progress in `PRAGMA user_version`.
  Migrations are never edited once they've run on your phone; add a new one, as with Cupping's hosted
  Supabase.
- **Repositories** (`src/db/repos/activities.ts`, `checkIns.ts`, `quests.ts`, `settings.ts`, …) are plain
  functions taking a `Db`. They map rows to domain types and own all SQL.
- **`saveCheckIn`** is the equivalent of Cupping's `submit_review`: one transaction that validates the
  payload with the shared Zod schema, computes XP with `src/domain`, and writes the check-in, its
  entries, follow-up answers, quest results and the XP ledger row together.
- **Dates.** A "day" is the phone's local calendar date stored as `YYYY-MM-DD` text. All date maths
  goes through `src/domain/dates.ts` (tested), never raw `Date` arithmetic in features. Timestamps are
  ISO strings.
- **Queries.** TanStack Query with `networkMode: "always"` (there is no network to wait for) and
  `retry: false`. There is no offline banner, since the app never needs the network.

### Schema (MVP, migration `0001_core`)

```
settings            key TEXT PK, value TEXT (JSON)          validated by a Zod schema with defaults
categories          id, name, sort_order, archived_at
activities          id, name, icon, points INT (≠ 0), category_id, repeat ('once_a_day'),
                    sort_order, archived_at, created_at
activity_messages   id, activity_id, text, sort_order       one per activity in the MVP; pools in M17
follow_up_questions id, activity_id, text, sort_order, archived_at
check_ins           day TEXT PK, kind ('activities' | 'nothing_notable'), net_points, xp_raw,
                    xp_applied, created_at, updated_at
check_in_entries    id, day → check_ins, activity_id, points (snapshot), position
follow_up_answers   entry_id, question_id, answer INT (0/1)  PK (entry_id, question_id)
quests              id, name, base_reward, created_at, deadline, pinned, last_asked_day,
                    done_at, archived_at
quest_steps         id, quest_id, text, sort_order, done_at
quest_events        id, quest_id, day, kind ('done' | 'step' | 'not_today'), xp, created_at
xp_ledger           id, day, source ('check_in' | 'quest' | …), ref, raw, applied, created_at
holidays            id, start_day, end_day, ended_early_on
```

- **Snapshots keep history true.** An entry stores the points it earned, so changing an activity's
  points later doesn't rewrite the past. Questions and activities with history are archived, never
  deleted.
- **Total XP is `sum(xp_ledger.applied)`.** The level, progress and "to go" are derived from it with
  `domain/levels.ts`. Nothing stores a level.
- **Ratings and streaks are derived**, not stored, so a change to the rating thresholds recolours
  history and a holiday added later is respected. A year of days is a few hundred rows, so computing
  them in TypeScript is fast enough. Measure in M9 before adding a cache.

### Notifications

- `src/features/notifications/` schedules **one notification per upcoming day** (the next 14 days) at
  the check-in time, instead of one repeating trigger. That way it can skip holiday days, and skip
  today once you've checked in. It reschedules on app start, after a check-in and after a settings
  change.
- Tapping the notification opens the check-in (`lifequest://check-in`, through
  `Notifications.addNotificationResponseReceivedListener` plus the last-response check on cold start).
- Android 13+ needs the `POST_NOTIFICATIONS` permission, asked during onboarding with a reason first.
- Verify against the SDK docs before building: how exact Android's date triggers are, the notification
  channel setup, and (for snooze, M18) whether action buttons run when the app is closed.

### Backup and restore

- **Back up** writes one JSON file (`lifequest-backup-YYYY-MM-DD.json`) with a `schemaVersion` and every
  table, then opens the share sheet (`expo-sharing`), so you choose where it goes: Drive, Files, email.
  This is the only time data leaves the phone, and only because you sent it.
- **Restore** picks a file (`expo-document-picker`), validates it with Zod, shows what's in it ("214
  check-ins, 18 activities, last one 29 Nov"), asks for confirmation, then replaces everything in one
  transaction. A backup from an older schema is migrated forward; one from a newer app is refused.

### Testing (from Cupping)

- Jest with `jest-expo` and React Native Testing Library.
- `src/domain/**/__tests__`: every game rule, written first (🧪).
- `src/db/**/__tests__`: repositories and migrations on in-memory `better-sqlite3`.
- `src/features/**/__tests__`: views from props, and pure helpers.
- Coverage target (M9): ≥ 90% on `src/domain/` and `src/db/`. No target for screens.

### Delivery (from Cupping)

- `app.config.ts` (typed), `eas.json` with `development` / `preview` / `production` profiles, remote
  app versioning with `autoIncrement` on production, `runtimeVersion: { policy: "appVersion" }`.
- Android only. Package `com.williamw.lifequest`, scheme `lifequest` (M0).
- GitHub Actions `ci.yml` `app` job: `npm ci`, lint, `format:check`, typecheck, `npm test -- --ci`.
- Dependabot, Prettier and the VS Code settings copied from Cupping.

---

## M0 — Settle the open questions

Each answer blocks a specific milestone. Decide them now and record them in `markdown/decisions.md`.

> **Status (29 Nov 2026): complete.** Every row in the table is decided and recorded in `decisions.md`,
> all with the recommended answer. The screens with no design (below) are built in the existing style
> and reviewed on the phone. Where later milestones say "no design, see M0", that is the rule.

| Question                                                  | Blocks       | Recommended starting answer                                                                                                                                                                                                                 |
| --------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default check-in time (open in the product doc)           | M4, M8       | 9:00 pm, as in the product doc's example and the Settings design. You set your own in onboarding anyway                                                                                                                                     |
| XP a typical good day should earn (open)                  | M2, M10      | About 60 to 80 XP. Level 1→2 takes 150 XP (about 2 good days); level 10→11 takes 600 (about a week). Matches the "Good day starts at 50" default. Revisit after the two weeks                                                                |
| Home-screen widget in the MVP? (open)                     | M19          | **No.** It needs native code and a separate rendering system; it stays in Phase 3                                                                                                                                                           |
| Holiday mode: MVP or later?                               | M8           | **MVP.** The doc lists it as one of the five MVP core features, though the roadmap box leaves it out. It's small and changes the streak rules, so build it with them                                                                        |
| Follow-up questions and activity history: MVP?            | M3           | **MVP.** They're part of feature 1 (custom activities) and both have designs. The history's streak tile waits for Phase 2                                                                                                                  |
| Titles on Home                                            | M7, M16      | Show the **title text** ("Apprentice") in the MVP, because the Home design leads with it and it's one lookup. Colour themes stay in Phase 3                                                                                                 |
| Positive/negative wording                                 | M3           | Use the design's **Nourishing / Draining** toggle in the UI; the domain calls them positive and negative                                                                                                                                    |
| "Repeatable"                                              | M3, M5       | **Once a day** only in the MVP (the doc's only example). The column exists, so "several times a day" can be added later                                                                                                                    |
| Editing a check-in after saving                           | M5           | You can reopen **today's** check-in until midnight and change it. It replaces that day's ledger row, recalculated from the total before it. Older days are final (back-fill in M18 is for missed days only)                                |
| Combo multiplier applies to…                              | M10          | **Positive XP only**, so a combo never makes a slip cost more. The day's rating uses raw net points before any multiplier                                                                                                                   |
| "First positive activity" for the comeback bonus          | M10          | The first one **ticked** in that check-in (stored order)                                                                                                                                                                                    |
| Quest partial credit and steps                            | M6, M12      | A quest split into N steps pays `base ÷ N` per finished step; the **bounty is paid only on the final step**, so finishing stays the big moment. "Did a piece of it" with no steps asks you to split, and the piece you did becomes step 1 |
| Quest bounty maths (check against the designs)            | M12          | +5% of base per undone day, holiday days excluded, capped at +100%. The Quest Board design agrees: base 60 at 9 days → 87 XP ("45% more"); base 60 at 16 days → 108                                                                       |
| When a quest becomes a boss                               | M12          | Older than 14 days, counted in calendar days including holidays ("Big one · 16 days" in the design). Boss health = steps left ÷ steps total                                                                                               |
| Streak on the day of a missed check-in                    | M2           | Today never breaks the streak until it's over. A past day with no check-in that isn't a holiday breaks it (or uses a shield from Phase 2)                                                                                                  |
| Your name on Home ("Good evening, William")               | M4           | Ask for a first name in onboarding (one extra field); editable in Settings                                                                                                                                                                  |
| Fonts                                                     | M1           | **Nunito** (rounded sans, closest to the designs) via `@expo-google-fonts/nunito`, in 400/600/700/800. Check against the PNGs before committing                                                                                           |
| App name, package, scheme                                 | M1, M9       | "Life Quest" (working name), `com.williamw.lifequest`, scheme `lifequest`. The package can never change once the app is on Play, so decide before any Play upload                                                                         |
| Crash reporting (Sentry, as in Cupping)?                  | M9           | **Leave it out.** It would send data off the phone, against "data stays on the phone". Add it later only if crashes you can't reproduce become a problem                                                                                  |
| Android Auto Backup of the database                       | M8           | Leave Android's default auto backup **on**: it goes to your own Google account and is a free safety net under the manual backup. Record it in `decisions.md`                                                                              |
| Haptics on check-in and level-up                          | M5           | Yes, with `expo-haptics` (allow `VIBRATE`, which Cupping blocked)                                                                                                                                                                           |
| Play Store or side-load?                                  | M9           | Side-load the `preview` APK for the MVP. It's for one person, and Play's closed-test rule (12 testers for 14 days) doesn't fit. Revisit if you want to share it                                                                          |

**Screens with no design yet.** Per `CLAUDE.md`, ask for a design (or approval to follow the existing
style) before building any of these:

- Onboarding: name, check-in time and notification permission, three positive activities, one habit to break (M4)
- Check-in step 2, the quest questions (Done / Did a piece / Not today), and the warning popup for a negative activity (M5)
- Day summary, level-up animation and the quest-done celebration (M5, M6)
- Activities list in full, the activity editor's icon, category and archive fields, and category management (M3)
- Quest add/edit with reward and deadline, the split sheet, and the missed-deadline prompt (M6, M12)
- Backup and restore confirmation (M8)
- Achievements, weekly quests, the title/theme unlock (Phase 2 and 3)

**Done when:** `markdown/decisions.md` has an answer for every row, and you've said for each screen
above whether to wait for a design or follow the existing style.

---

## M1 — App foundations

### 1.1 Scaffold 🔧

- `npx create-expo-app@latest` into this repo (keep `designs/`, `logos/`, `CLAUDE.md`, `markdown/`), on the
  same Expo SDK as Cupping unless a newer one is out. Check the versioned docs as `AGENTS.md` says.
- Copy from Cupping and adapt: `tsconfig.json` (strict, `@/*` path alias), `eslint.config.js` (with the
  copy rule), `.prettierrc.json`, `.prettierignore`, `.gitignore` (drop the Supabase lines),
  `.vscode/`, `.claude/settings.json` (Expo plugin), `.github/dependabot.yml`, `.github/workflows/ci.yml`
  (the `app` job only).
- `app.config.ts` from Cupping, cut down: name, slug, scheme `lifequest`, `com.williamw.lifequest`,
  `userInterfaceStyle: "automatic"`, `typedRoutes` and `reactCompiler`, plugins `expo-router`,
  `expo-splash-screen`, `expo-sqlite`, `expo-notifications`, `expo-font` if needed. Only the
  permissions the app uses (`POST_NOTIFICATIONS`, `VIBRATE`, plus whatever exact scheduling needs, see
  M8), and block the rest as Cupping does (location, camera, microphone, storage, `AD_ID`).
- npm scripts as in Cupping, minus the `db:*` ones: `start`, `android`, `lint`, `format`,
  `format:check`, `typecheck`, `test`.
- `eas init` and `eas.json` with the three profiles (development and preview build an APK; arm64 only
  for those two, as Cupping does).
- On GitHub: branch protection on `main` with CI as a required check, Dependabot and secret scanning.

### 1.2 Theme tokens and fonts 🔧

- `src/lib/theme/tokens.ts`, on Cupping's pattern (`Theme` type, `buildTheme`, contrast checks). Light
  theme colours from the designs (sample them from the PNGs to confirm): cream background (~`#F5F2EC`),
  white surfaces, near-black text (~`#2E2A25`), muted text (~`#6E675E`), sage-green primary
  (~`#4F7D63`) with its tint (~`#E3ECE5`), terracotta for bosses and warnings (~`#B9543E`, tint
  ~`#F6E3DF`), amber for holiday mode and young quests (~`#DDA640`, tint ~`#FAEEDA`).
- Day-rating colours from the Stats legend: Rough (salmon), Steady (stone), Good (light sage), Epic
  (sage).
- A dark theme, generated the same way and contrast-checked by the existing `tokens.test.ts` approach.
- Spacing, radius (the designs use very round cards and pill buttons) and type-scale tokens.
- Fonts from M0 with `useFonts`, holding the splash screen until fonts and migrations are ready.
- `ThemeProvider` / `useTheme()` driven by `useColorScheme()`, with an override from settings (wired in
  M8).

### 1.3 Copy file

- `src/lib/copy/en.ts`, one typed `copy` object grouped by area (`common`, `tabs`, `home`, `checkIn`,
  `activities`, `quests`, `stats`, `settings`, `onboarding`, `notifications`, `backup`, `errors`, `a11y`).
- Value-dependent text is a function: `copy.home.greeting(partOfDay, name)`,
  `copy.home.xpProgress(into, needed)` → "340 of 450 XP · 110 to go", `copy.quests.age(days)`,
  `copy.quests.worthMore(pct)`.
- The lint rule passes from the first screen.

### 1.4 Database foundation 🧪

- `src/db/client.ts`, the `Db` interface and its two adapters (`expo-sqlite` in the app,
  `better-sqlite3` in Jest), the migration runner and migration `0001_core` (schema above).
- `src/db/repos/settings.ts` with a Zod settings schema and defaults: name, check-in time, snooze
  minutes, quests per night (3), rating thresholds (0 / 50 / 100), combo on, comeback on, theme.
- Tests: migrations run on an empty database and again with nothing to do; foreign keys are enforced;
  activity points can't be 0; one check-in per day; settings read back with defaults filled in.

### 1.5 Providers and navigation shell

- Root `app/_layout.tsx` as in Cupping: `GestureHandlerRootView`, `SafeAreaProvider`, `ThemeProvider`, an
  error boundary with `ErrorFallback`, `QueryClientProvider`, `DbProvider` (opens and migrates),
  `BottomSheetModalProvider`.
- Stage guard with `Stack.Protected`, as Cupping does for auth: `loading` → `onboarding` (no
  activities and onboarding not finished) → `app`. Simpler, since there is no account.
- Custom tab bar matching the designs: four icons (home, checkbox, list, flag); the active one becomes
  a tinted pill with its label. The check-in tab opens the `check-in/` modal instead of a tab screen,
  like Cupping's "+ Rate".
- Placeholder screens for each route. Shared components: `Screen`, `Text`, `Button` (filled, outline,
  dark), `Card`, `Chip`, `Pill`, `CircleButton` (header buttons), `ProgressRing`, `ProgressBar`,
  `Stepper`, `TextField`, `YesNo`, `Toggle` (segmented).

**Done when:** the app opens on the phone with themed tabs and fonts in light and dark mode, the
database is created on first launch, `npm test` passes, and CI is green on a PR.

> **Status (29 Nov 2026): built in code, not yet seen on a phone.** Lint, typecheck, Prettier, 38 Jest
> tests, `expo-doctor` (20/20) and an Android bundle (`expo export`) all pass. Expo SDK 58.1.
>
> **Where things are.** `src/db/`: the `Db` interface (`types.ts`), `createDb.ts` (BEGIN/COMMIT
> transactions behind a lock, so foreign keys stay on and nothing interleaves), `expoDb.ts` (app),
> `testing/nodeDb.ts` (Jest, on better-sqlite3), `migrate.ts`, `migrations/0001_core.ts` and
> `repos/settings.ts`, with tests. `DbProvider` opens and migrates `lifequest.db` through
> `SQLiteProvider`. Settings are one row per key, validated by `src/domain/settings.ts`, so a new
> setting needs no migration. Theme colours were sampled from the PNGs. The designs' muted grey
> `#6B645B` failed 4.5:1 on the Settings panel, so it is `#635C54`. The stage guard is
> `features/onboarding/stage.ts`. Until M4, the onboarding placeholder has one button that marks
> onboarding done.
>
> **Differences from the plan.** The tab route is `(tabs)/check-in-tab` because `/check-in` is the
> modal, like Cupping's `rate` tab and `review` modal. Stepper, TextField, YesNo and the segmented
> toggle are left for M3, where they are first used, rather than built unused now. Icons are Feather
> (line icons, matching the designs). The splash is the sprout on the logo green, so there is a colour
> change into the cream app.
>
> **Still to do (needs you):** `eas init` (links the project to your Expo account), a development
> build on the phone (`eas build --profile development --platform android` or `npx expo run:android`)
> to check the tabs, fonts and dark mode, and branch protection on GitHub once CI has run on a PR.

---

## M2 — Game rules (TDD)

All in `src/domain/`, pure functions, tests first. These are the rules every screen depends on, the
way Cupping's scoring was settled in SQL before any screen used it.

### 2.1 Dates 🧪

`dates.ts`: `today()`, `addDays`, `daysBetween`, `isMonday`, `weekStart`, `partOfDay(time)` (for "Good
evening"), and a check that local midnight and DST changes don't skip or repeat a day.

### 2.2 XP and levels 🧪

`levels.ts`:

- `xpToNext(level) = 100 + 50 × level`; `levelStart(level)` = the sum for the levels below it.
- `levelFor(totalXp)` → `{ level, into, needed, toGo }`. Tests: 0 XP is level 1 with 0 of 150; the Home
  design's "Level 7 · 340 of 450 · 110 to go" is total XP 1,990; 10→11 needs 600.
- `applyXp(total, delta)`: the floor rule. Negative XP never takes you below the start of your current
  level. Tests: a slip at level start leaves XP unchanged; a positive day can level up; a negative day
  can't drop a level.
- `titleFor(level)`: Novice (1–4), Apprentice (5–9), Adventurer (10–14), Hero (15–19), Legend (20+).
  Check the boundaries against M0 (the design shows level 7 as Apprentice, which fits).

### 2.3 Day XP 🧪

`dayXp.ts`: `scoreDay(entries, context, settings)` → `{ netPoints, xpRaw, breakdown }`. In the MVP it's
the sum of points (the doc's example: run +30, meditation +15, doomscrolling −20 → +25). Phase 2 adds
combo and comeback to the same function (M10), so the breakdown type allows them from the start.

### 2.4 Check-in streak 🧪

`streaks.ts`: `checkInStreak(checkInDays, holidays, today)` → `{ current, best }`. "Nothing notable"
days count. Holiday days pause it (they neither add nor break). Today is still open, so the streak
from yesterday stands until midnight. Tests for each.

### 2.5 Holidays 🧪

`holidays.ts`: `isHoliday(day, holidays)`, `presetRange(start, '3d' | '1w' | '2w')`, `resumeDay(range)`,
and ending early. Test the Settings design: 21 Dec 2026 to 3 Jan 2027 is "14 days off", resuming Mon 4
Jan.

### 2.6 Quests 🧪

`quests.ts`:

- `questsToAsk(quests, today, max)`: pinned first, then the ones asked longest ago (never-asked first,
  oldest created first), at most `max` (setting, default 3), done and archived excluded.
- `ageDays(quest, today)`.
- `stepReward(quest)` and `completeReward(quest)` from the M0 decision (the bounty term is 0 until M12).

### 2.7 Check-in schema 🧪

`checkIn.schema.ts`: the Zod schema the check-in screens and `saveCheckIn` share: day, kind,
entries (activity id, follow-up answers), quest results (`done` | `step` | `not_today`, with an optional
new step list). Tests: "nothing notable" has no entries; an activity can't appear twice (once a day);
answers only for that activity's questions.

**Done when:** every rule above has passing tests and `src/domain/` coverage is ≥ 90%.

> **Status (30 Nov 2026): complete.** Written test-first (all seven suites failed before the code
> existed). 133 Jest tests pass. Coverage across `src/domain/` and `src/db/` is 97.9% of lines.
> Lint, typecheck and Prettier pass.
>
> **Where things are.** `src/domain/`: `dates.ts` (`Day` strings, counted in UTC so daylight saving
> can't skip a day), `levels.ts` (`levelFor`, `applyXp` with the floor, `reapplyXp` for editing today,
> `titleFor`, which returns a key; the words go in the copy file), `dayXp.ts`, `streaks.ts`,
> `holidays.ts`, `quests.ts` and `checkIn.schema.ts` (plus `unknownAnswers` for the check that needs
> the database). Two new limits are in `limits.ts`: 80 characters per quest step, at most 10 steps.
>
> **Choices made while building (recorded in `decisions.md`):** "End holiday now" makes that day a
> normal day again, so today's check-in counts. Between midnight and 5 am, Home still says "Good
> evening".
>
> **For M5 to handle:** `questsToAsk` sorts quests asked today to the back. When today's check-in is
> reopened, pass in the quests asked earlier today so the same ones come up again.

---

## M3 — Activities

Designs: `life-quest-3-activities-edit.png`, `life-quest-4-activity-history.png`.

### 3.1 Repository 🧪

`src/db/repos/activities.ts`: list by category (active only, or with archived), get one with its
message and questions, create, update, archive and unarchive, reorder. Categories: create, rename,
reorder, archive. Questions: add, edit, reorder, remove (archived if it has answers, deleted if not).
Tests for each, including "archiving keeps history" and "a removed question with answers is archived".

### 3.2 Activities tab

- Title "Activities" with a round + button.
- Sections by category (uppercase heading, e.g. BODY), rows with the name and points (green +, red −).
- Tap a row for its history (3.4). Long-press or an edit action opens the editor.
- Archived activities in a collapsed section at the bottom, with unarchive.
- Empty state pointing to the + button.

### 3.3 Edit activity sheet

Bottom sheet as in the design: title "Edit activity" / "New activity" and Cancel; **Name**; the
**Nourishing / Draining** toggle next to a points **stepper** (− +30 +; steps of 5, sign follows the
toggle); **Success message when you log it** (it becomes "Warning message…" for Draining); **Follow-up
questions · yes / no** with the helper text, drag handles to reorder, × to remove, and a dashed "+ Add a
yes/no question" row; **Save**. Also icon, category and Archive (no design yet, see M0). React Hook Form
+ Zod.

### 3.4 Activity history 🧪

- Header: back, name, "Body · +30 XP each time", Edit.
- Tiles: "14× this month", "420 XP earned". The current-streak tile waits for M11.
- **Follow-up answers · last 14 runs:** each question with "9 of 14 yes" and a bar. "Runs" is the
  activity's own noun in the design; use "last 14 times" unless M0 decides otherwise.
- **History:** a row per logged day, newest first, with points and an answer chip per question ("5 km+:
  Yes" green, "Stretched: No" stone). The chip label is the question text in the MVP (short labels
  would need a new question field; ask first).
- Pure helpers (tested): yes-rates over the last N, month count, XP earned.

**Done when:** you can create, edit, reorder and archive activities with follow-up questions on the
phone, and the history screen shows seed check-ins correctly.

> **Status (30 Nov 2026): built in code, not yet seen on a phone.** 197 Jest tests (rules,
> repository, helpers and screen tests from props), lint with no warnings, typecheck, Prettier,
> `expo-doctor` 20/20 and an Android bundle all pass.
>
> **Where things are.** Rules: `domain/activities.ts` (input schema, Nourishing/Draining sign, the
> stepper's steps of 5, `moveItem`) and `domain/history.ts` (month count, XP earned, yes-rates).
> Database: `db/repos/activities.ts` (categories, activities with their message and questions saved
> in one transaction, archive, order, history). Screens: `ActivitiesView`, `ActivityEditor`,
> `CategoriesSheet` and `ActivityHistoryView` draw from props. `ConnectedActivityEditor` wires the
> editor to the database, so the list and the history screen both open it. Shared components:
> `Sheet`, `TextField`, `SegmentedToggle`, `Stepper` and `DragList`.
>
> **How it behaves.** Tapping an activity opens its history; Edit there opens the sheet; + adds one.
> A removed question that has answers is archived, so old history still shows its answers; one with
> no answers is deleted. Removing a category keeps its activities, with no category. Archived
> activities sit in a collapsed "Archived" section and open the same way, with "Bring back" in the
> editor. The history chips use the full question text ("Did you run 5 km or more?: Yes").
>
> **Differences from the plan.** Sheets use React Native's `Modal`, as Cupping's do, not
> `@gorhom/bottom-sheet`. The modal handles the keyboard on Android, and closing it resets the
> form. `@gorhom/bottom-sheet` is now unused. Dragging uses React Native's PanResponder (no new
> library), with move up and move down actions for screen readers. There is no reordering of
> activities themselves in the list (the plan only lists it for the repository), and the order
> follows when they were added. Each new activity starts as Nourishing +10 with a star icon.
> `expo-asset` was added as a direct dependency: the icon library needs it, and it was only nested
> inside `expo`.
>
> **Only a phone can confirm:** dragging question rows inside the sheet (and that the sheet doesn't
> scroll instead), the keyboard covering fields, the floating tab bar not covering the last row,
> and Feather icons drawing.

---

## M4 — First launch

No design yet (M0). From the product doc: "First launch asks for three things: your check-in time, three
positive activities and one habit to break. You're playing within a minute."

- A short pager: your name (M0) → check-in time, with the notification permission request and a line
  explaining it → three Nourishing activities (name, points, message; questions can wait) → one
  Draining activity → "You're ready" and Home.
- Each step reuses the M3 editor fields in a lighter form.
- The stage guard moves to `app` once it's finished. Interrupting it resumes on the step you reached.
- Tests: you can't finish with fewer than three positive activities and one negative; the time is saved.

**Done when:** a fresh install goes from launch to Home in about a minute, with the reminder scheduled.

> **Status (30 Nov 2026): built in code, not yet seen on a phone. Needs a new development build**
> (it adds `expo-notifications` and `@expo/ui`, both native). 218 Jest tests, lint with no
> warnings, typecheck, Prettier, `expo-doctor` 20/20 and an Android bundle pass. The generated
> manifest has `POST_NOTIFICATIONS` and `RECEIVE_BOOT_COMPLETED`.
>
> **Where things are.** `features/onboarding/OnboardingView.tsx` (five steps, drawn from props),
> `StarterCard.tsx`, `steps.ts` (order, Back rules, starter drafts, tested) and `useOnboarding.ts`.
> The route is `app/(onboarding)/welcome.tsx`. `db/repos/onboarding.ts` `saveStarters` writes the
> starter activities and the next step in one transaction. For that, `writeActivity` and
> `writeSettings` were split out of the save functions. The step reached is the `onboardingStep`
> setting, so leaving part-way resumes there. `domain/time.ts` handles "HH:MM"; `copy.time.label`
> gives "9:00 pm". `components/TimeField.tsx` is the Settings design's time box, opening Expo UI's
> `TimePickerDialog`. `features/notifications/permissions.ts` creates the "Daily check-in" channel
> before asking, because Android 13+ won't show the prompt without one.
>
> **How it behaves.** Name (optional) → check-in time (9:00 pm pre-filled; Next asks for
> notification permission, and a no still moves on) → three Nourishing activities (name required,
> points +10 by default, message optional) → one Draining (−10) → "You're ready, William" → Home.
> Back works on the time and Nourishing steps only. After the Nourishing activities are saved,
> going back would create them twice.
>
> **Differences from the plan.** The reminder isn't scheduled yet: scheduling is built once, in M8,
> with the holiday-aware 14-day schedule. M4 saves the time and gets the permission. The
> notification uses the app icon until M8 adds a white notification icon.
>
> **Only a phone can confirm:** the permission prompt appearing on Android 13+, the Material time
> picker's look, and the keyboard on the starter cards.

---

## M5 — Daily check-in

Design: `life-quest-2-check-in.png` and the product doc's check-in flow diagram. Opened from the tab
bar, the Home card and the notification.

### 5.1 Check-in state 🧪

- A `CheckInProvider` holding one React Hook Form instance over the M2.7 schema, like Cupping's
  `ReviewWizardProvider`.
- Opening today's check-in when one is saved loads it for editing (M0).
- A draft saved on every change and when the app goes to the background, cleared on save. It's kept
  for today only, since yesterday's draft is stale.

### 5.2 Step 1, activities

- Top bar: Close, two progress dashes (activities, quests), a live XP tally ("+25 XP").
- "What did you do today?", "3 picked · Nothing notable today".
- Search, then activities grouped by category as tick rows.
- **Ticking an activity opens its popup straight away:** the activity's icon in a tinted circle, "+30 XP",
  the name in small caps, your message, then "A couple of quick ones" with Yes/No for each follow-up,
  and Save. Draining activities use the warning style (amber, per the flow diagram; no design, see M0).
  Questions can be left unanswered. Unticking removes the entry and its answers.
- **Nothing notable today** saves a `nothing_notable` check-in (0 XP, streak kept) after a confirm, then
  shows the summary.
- "Next: your quests" (or "See your day" when no quests are due).

### 5.3 Step 2, quests

Up to N quests from `questsToAsk`. Each asks **Done** / **Did a piece of it** / **Not today** (no design,
see M0). "Did a piece" with no steps opens the split sheet (M6.3). Results are held in the form and
saved with the check-in.

### 5.4 Saving 🧪

`saveCheckIn(db, payload, now)` in one transaction: validate, snapshot points, `scoreDay`, `applyXp`
(replacing today's earlier ledger row when re-editing), write entries and answers, apply quest results
(rewards to the ledger, `last_asked_day` on every quest asked), then reschedule notifications. Returns
before/after level and XP for the summary. Tests: the doc's +25 example; re-editing today replaces
rather than adds; the floor applies; a quest done in the check-in pays once.

### 5.5 Day summary and level-up

- Summary (no design, see M0): XP gained or lost, the check-in streak, quests finished, and in Phase 2
  the day's rating and any combo or comeback bonus.
- A **full-screen level-up animation** at the end of the check-in when you levelled up (Reanimated, plus
  haptics from M0), showing the new level and, when it changes, the new title.
- Done → Home.

**Done when:** a full check-in with three activities, follow-up answers and two quests takes under a
minute on the phone, the XP and level on Home move, "Nothing notable today" keeps the streak, and
reopening today's check-in edits it without double-counting.

> **Status (30 Nov 2026): built in code, not yet seen on a phone. Needs a new development build**
> (`expo-haptics` is native). 271 Jest tests, lint with no warnings, typecheck, Prettier,
> `expo-doctor` 20/20 and an Android bundle pass.
>
> **Where things are.** Database: `db/repos/checkIns.ts` `saveCheckIn` (one transaction:
> validation, point snapshots, answers, XP with the floor, replacing an earlier save of the same day,
> and quest answers with their steps and rewards), `getCheckIn`, `totalXp` and `checkInDays`;
> `db/repos/quests.ts` (`listOpenQuests`, `getQuest`, `questsAnsweredOn`; M6 adds the rest);
> `db/repos/holidays.ts` (`listHolidays`); `db/repos/drafts.ts` with migration `0002_drafts`.
> Rules: `domain/quests.ts` `questOutcome` (what Done / Did a piece / Not today does, including
> splitting). Screens: `features/check-in/` has `CheckInProvider` (one check-in from open to summary),
> `form.ts` (ticks, answers, tally, payload, draft schema; a small set of pure functions rather than
> React Hook Form), `ActivitiesStepView`, `ActivityPopup`, `QuestsStepView`, `SummaryView`,
> `LevelUpOverlay`, `CheckInHeader` and `haptics.ts`. Routes: `app/check-in/index`, `quests` and
> `summary`.
>
> **How it behaves.** Tapping an activity ticks it and opens its popup at once: icon, "+30 XP", the
> name, your message, and its yes/no questions. Draining ones show the warning in an amber box.
> Tapping a ticked activity reopens the popup to change answers, or "I didn't do this" to untick.
> The top bar shows the live tally. "Nothing notable today" asks once, then saves. Next goes to the
> quests (only when some are due) or straight to the summary. Quests asked are fixed when the check-in
> opens. Unanswered ones count as "Not today". "Did a piece" on a quest with no steps asks for a split.
> The summary shows the day's XP, level and title with a ring, the streak and quest progress. A
> level-up plays full screen first, with "You're now an Apprentice" when the title changes. The draft
> is written after every change and restored if the app closes. Reopening today's check-in loads it
> for editing (see decisions.md for quests).
>
> **Differences from the plan.** No haptics permission is needed (decisions.md). The level-up uses
> React Native's `Animated`, not Reanimated, so it runs in tests too. Quests can't be added until M6,
> so the quest step only appears once M6 exists. Home's "Edit today's check-in" comes with M7. Until
> then, the check-in tab reopens today's check-in.
>
> **Only a phone can confirm:** the popup and level-up look, haptics, the draft after force-closing
> the app, and the whole flow taking under a minute.

---

## M6 — Quest Board basics

Design: `life-quest-5-quest-board.png` ("Putting off").

### 6.1 Repository 🧪

`src/db/repos/quests.ts`: add, edit, pin and unpin, add and reorder steps, mark a step done, mark done,
archive. Marking done outside a check-in writes its own ledger row and event. Tests for each, including
"steps pay base ÷ N" and "done pays once".

### 6.2 Board screen

- Title "Putting off", subtitle "Each day you wait, finishing is worth a little more."
- Quick-add field "Something you keep postponing…" with **Add** (default reward from `limits.ts`; edit
  afterwards to change the reward or set a deadline).
- Cards: name, "9 days · worth 45% more", the reward in XP, a progress ring. In the MVP the ring shows
  steps done; it shows bounty growth once M12 adds it.
- Tap a card to edit it, pin it, mark it done or archive it. **Mark done any time**, not only at check-in.
- Done quests in a collapsed "Finished" section.

### 6.3 Steps and splitting

- Split sheet (no design, see M0): add the smaller steps; the first can be marked as the piece you
  already did.
- A quest with steps shows "Next tiny step: …" with **Did that step** and **Split**, as on the boss card in
  the design. The boss styling itself waits for M12.

### 6.4 Celebration

"Done" plays a big celebration (Reanimated confetti or a burst, haptics) and shows the XP earned.

**Done when:** you can add, split, step through, pin and finish quests from the board and from the
check-in, and the check-in asks about at most three a night, rotating, pinned first.

> **Status (30 Nov 2026): built in code, not yet seen on a phone.** No new native code (the date
> picker is Expo UI, already in the M4 build). 307 Jest tests, lint with no warnings, typecheck,
> Prettier, `expo-doctor` 20/20 and an Android bundle pass.
>
> **Where things are.** Rules: `domain/quests.ts` gains `questInputSchema`, `xpPaid` on
> `QuestState`, and `nextStepReward`. Step rewards now split what's left of the reward (see
> decisions.md). Database: `db/repos/quests.ts` adds `createQuest`, `updateQuest`, `setPinned`,
> `archiveQuest`, `saveSteps` (unfinished steps only), `completeStep`, `completeQuest`,
> `listFinishedQuests`, and `recordQuestAnswer`, which the check-in and the board share so both pay
> the same way. A test checks a split at check-in and the rest from the board pays the reward
> exactly. Screens: `features/quests/QuestBoardView`, `QuestSheet`, `Celebration`, `format.ts`
> (tested) and `useQuests.ts`. `components/DateField` uses Expo UI's `DatePickerDialog`. The route is
> `app/(tabs)/quests.tsx`.
>
> **How it behaves.** "Putting off": type a quest and tap Add (50 XP). Cards show a ring (steps done),
> "16 days · one step done · Pinned · due 4 Dec" and the XP still to earn. Quests with steps show
> "Next tiny step:" with **Did that step** and **Split**. Tapping a card opens the sheet: name, reward
> (± 10), deadline, unfinished steps (drag to reorder, add, remove), "Ask about it every night"
> (pin), Save, **Mark it done** and "Remove from the board". Split opens the same sheet with blank
> steps. Done plays a burst of dots, "+60 XP" and any level-up; a step gets a smaller "One step
> closer". Finished quests sit in a folded "Finished" list with what they earned.
>
> **Differences from the plan.** The ring shows steps done until M12 makes it the bounty. Boss cards
> (the terracotta "Big one") come with M12, as planned. Deadlines are stored and shown ("was due 28
> Nov" once passed); the missed-deadline prompt is M12. The celebration uses React Native's
> `Animated`, not Reanimated, so it runs in tests.
>
> **Only a phone can confirm:** the date picker picking the right day, dragging steps in the sheet,
> the celebration's look, and the quest step in tonight's check-in now that quests exist.

---

## M7 — Home

Design: `life-quest-1-home.png`.

- Header: "Sunday, 29 November", "Good evening, William", round Stats and Settings buttons. Stats is
  hidden until M14, unless you'd like a simple version sooner.
- Level card: a progress ring around the plant mark, "LEVEL 7", the title, "340 of 450 XP · 110 to go".
- Chips: "12-day streak", "1 streak shield" (M11), "Today: Good" (M10, tinted by rating). In the MVP,
  only the streak chip shows.
- Check-in card: "How was your day?", "A minute to look back, then rest.", **Start check-in**. Once done
  today, it changes to a summary with "Edit today's check-in" (no design, see M0).
- **Waiting for you:** the top two quests by age with a coloured dot (terracotta for bosses, amber
  otherwise), "16 days · one step done", and the reward. "See all" opens the Quests tab.
- During a holiday, a holiday banner replaces the check-in card (no design, see M0).
- **Suggestions** (added 30 Nov 2026; Product Design, "5. Suggestions on Home"; no design image, so
  the existing style): up to three of your own Nourishing activities you could still do today, under
  the check-in card. Each shows the name, when you last did it ("4 days ago", "Not yet") and its XP
  ("+30 XP"). Tapping one opens the check-in with it already ticked, so its popup appears straight
  away (`/check-in?tick=<id>`, which M5's check-in reads). Hidden once today's check-in is saved,
  during a holiday, or when every Nourishing activity is done today. Never suggests anything you
  didn't create.
  - 🧪 `domain/suggestions.ts` `suggestActivities(activities, lastDone, loggedToday, today, max)`:
    active, positive and not logged today; longest since last done first; never-logged after them;
    ties by list order. Phase 2 (M11) puts an activity whose streak would break tonight first.
  - 🧪 A repository query for each activity's last logged day (`max(day)` per activity in
    `check_in_entries`).
- `HomeView` drawn from props, with a test for each state (new user, done today, holiday, with and
  without suggestions).

**Done when:** Home shows the right level, XP, streak, quests and suggestions on the phone, every
button goes where it should, and tapping a suggestion opens the check-in with it ticked.

> **Status (30 Nov 2026): built in code, not yet seen on a phone.** No new native code. 327 Jest
> tests, lint with no warnings, typecheck, Prettier, `expo-doctor` 20/20 and an Android bundle pass.
> Coverage of `src/domain/` and `src/db/` is 99% of lines.
>
> **Where things are.** Rules: `domain/suggestions.ts` (`suggestActivities`). Database:
> `lastLoggedDays` and `xpOnDay` in `db/repos/checkIns.ts`. Screen: `features/home/HomeView.tsx`
> (drawn from props), `format.ts` (date line, waiting quests, "Big one", holiday today; tested) and
> `useHome.ts`. `components/Sprout.tsx` draws the sprout in the level ring. Route:
> `app/(tabs)/home.tsx`. The check-in reads `?tick=<id>`: `CheckInProvider` ticks that activity, and
> `ActivitiesStepView` opens its popup at once (`initialOpenId`).
>
> **How it behaves.** As in design 1: "Sunday, 29 November", "Good evening, William" (no name: "Good
> evening"), the level ring with the sprout, "LEVEL 7", "Apprentice", "340 of 450 XP · 110 to go",
> the streak chip (hidden at 0), and the green "How was your day?" card. After checking in, the card
> becomes "Checked in today · +25 XP today. Rest well." with "Edit today's check-in". On a holiday
> it's an amber "You're on holiday · Back on Mon 4 Jan" card. "Still time today" lists up to three
> suggestions ("Went for a run · 4 days ago · +30 XP"); tapping one opens the check-in with it ticked
> and its popup showing. They're hidden after checking in and on holidays. "Waiting for you" shows
> the two oldest quests: a red dot over 14 days, amber otherwise. "See all" or a tap goes to Quests.
>
> **Differences from the plan.** The Stats button is hidden until M14 builds that screen (Settings
> stays). The shield and "Today: Good" chips wait for M11 and M10. The check-in tab now always opens
> the check-in, and Home's card says when it's an edit. Home's quest rows say "worth 45% more" once
> M12 adds bounties.
>
> **Only a phone can confirm:** the layout against the design (ring size, type sizes), the sprout
> drawing, and a suggestion opening its popup.

---

## M8 — Settings: reminder, holiday mode, backup

Design: `life-quest-7-settings.png`.

### 8.1 Settings screen

- **Daily check-in reminder** card: the time in large type, a "Change" time picker, and "Paused Mon 21 Dec
  – Sun 3 Jan" during a holiday.
- **Quests asked each night** (1–5), **Good day starts at** (XP; used from M10), **Combo bonus** and
  **Comeback bonus** toggles (used from M10; hide them until then or show them disabled, your choice in
  M0). **Snooze for** waits for M18.
- Your name, appearance (system, light, dark) and an About row with the version.

### 8.2 Reminders 🔧 🧪

- `expo-notifications` with an Android channel, "What did you do today?" at the chosen time.
- The 14-day schedule from the technical design: no notification on holiday days or once today's
  check-in is saved. A pure `reminderDays(today, settings, holidays, doneToday)` function, tested.
- Tapping it opens the check-in. Verify on the phone that it fires with the app closed, after a reboot,
  and with battery saver on.

### 8.3 Holiday mode 🧪

The card as in the design: palm icon, "Holiday mode", "No check-ins while you're away", checkbox, presets
**3 days**, **1 week**, **2 weeks**, **Custom** with From and Until dates, and the summary "14 days off.
Check-ins start again on Mon 4 Jan. Your streak and quest bounties are paused, not lost." Plus **End
holiday now**. Saving reschedules reminders. Tests: the streak is untouched across a holiday; ending
early resumes the next day.

### 8.4 Backup and restore 🔧 🧪

**Back up** and **Restore** buttons, as described in the technical design. Tests (in `src/db`):
round-trip every table; reject a corrupt file, a newer schema or the wrong app; an older schema is
migrated; a failed restore leaves the database untouched.

**Done when:** the reminder arrives at the set time on the phone and opens the check-in, a holiday stops
it and leaves the streak alone, and a backup restored on a fresh install brings everything back.

> **Status (30 Nov 2026): built in code, not yet seen on a phone. Needs a new development build**
> (`expo-file-system`, `expo-sharing` and `expo-document-picker` are native, and the notification icon
> is a plugin setting). 359 Jest tests, lint with no warnings, typecheck, Prettier, `expo-doctor`
> 20/20 and an Android bundle pass.
>
> **Where things are.** Rules: `domain/reminders.ts` (`reminderTimes`) and `holidayProblem` in
> `domain/holidays.ts`. Database: `db/backup.ts` (export, `parseBackup`, `restoreBackup`,
> `summarizeBackup`) and `db/repos/holidays.ts` (`saveHoliday`, `endHoliday`). Notifications:
> `features/notifications/reminders.ts` (handler, `syncReminders`) and `useReminders.ts`
> (`useReminderSync`, `useReminderTaps`, both in the root layout). Files: `features/backup/
> backupFiles.ts` (cache file and share sheet; document picker and read). Screen:
> `features/settings/SettingsView.tsx`, `holiday.ts` and `useSettingsActions.ts`; route
> `app/settings.tsx`. `assets/images/notification-icon.png` is the white sprout.
>
> **How it behaves.** Reminders: the next 14 evenings at your time are scheduled as separate
> notifications, skipping holiday days (looking further ahead so the first evening back gets one) and
> today once you've checked in or the time has passed. They resync when the time, a holiday or
> today's check-in changes, and when the app comes to the front. "What did you do today?" opens the
> check-in, whether the app was open or closed. Settings, as in design 7: the reminder card with the
> time box, "Paused Mon 21 Dec – Sun 3 Jan" during or before a holiday, and a warning if
> notifications are off. Holiday mode: switching on starts a week from today. 3 days / 1 week / 2 weeks
> keep the start; Custom shows From and Until; the summary reads "14 days off. Check-ins start again on
> Mon 4 Jan…". Switching off ends it today (or cancels one not started). Then quests asked each night
> (1–5), your name, appearance (System, Light, Dark), Back up and Restore, and the version. Back up
> writes `lifequest-backup-YYYY-MM-DD.json` and opens the share sheet. Restore picks a file, checks it
> and shows "It has 214 check-ins, 18 activities…" before replacing everything in one transaction. A
> file that isn't a backup, is from a newer app or is damaged changes nothing.
>
> **Differences from the plan.** "Snooze for" (M18), "Good day starts at" and the Combo and Comeback
> switches (M10) are hidden until they do something. Quests per night is a − 3 + stepper rather than
> the design's dropdown. Holidays can't start in the past, run over 60 days or overlap.
>
> **Only a phone can confirm:** the reminder arriving at the time (Android may deliver a few minutes
> late without the exact-alarm permission), tapping it with the app closed, the notification icon,
> the share sheet and picker with Google Drive, and a restore on a fresh install.

---

## M9 — MVP hardening and first build

### 9.1 States and errors

Every screen has loading, empty and error states (a failed database read shows retry). An error
boundary catches render errors, as in Cupping.

### 9.2 Accessibility

Labels on icon buttons and the tab bar, the progress ring read as "Level 7, 340 of 450 XP", Yes/No as a
radio pair, touch targets ≥ 44 pt, text scaling to 1.3× without clipping, and contrast checked in both
themes.

### 9.3 Performance

Seed a year of daily check-ins (a dev-only `seedYear()` helper) and check that Home, the history screen
and the check-in open quickly on the phone. Add caching only if something is measurably slow, and
record the measurement in `decisions.md`.

### 9.4 Assets 🔧

- App icon, adaptive icon and splash from `logos/`. The Android mipmaps there go up to xxxhdpi. Expo
  wants a 1024 px icon and a 1024 px adaptive foreground and background, so export larger versions
  from the logo's source (or confirm the 512 px Play Store icon is acceptable). The splash uses the
  cream background.

### 9.5 Checks and build

- [x] `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` green (361 tests)
- [x] `npx expo-doctor` reports no issues, and `npx expo install --check` no mismatches
- [x] Coverage ≥ 90% on `src/domain/` and `src/db/` (99% of lines)
- [x] No network calls in the bundle except the share sheet you open yourself (none in `src/`;
      `INTERNET` is removed from preview and production builds)
- [ ] `eas build --profile preview --platform android`, installed on the phone
- [ ] A full day on the phone: reminder → check-in → summary → Home, plus a backup to Drive

**Done when:** the preview APK is on your phone and you've started the two weeks of daily use. Note
point values and anything annoying in `markdown/decisions.md` as you go; it feeds Phase 2.

> **Status (30 Nov 2026): code done. The preview build and a day on the phone are yours to do.**
>
> **9.1 States.** Every screen has loading and error states with retry. The check-in and Settings
> used to show a blank screen while loading, and the check-in stayed blank forever if a read failed.
> Both now use `components/LoadState.tsx` (`Loading`, `LoadFailed` with retry and, in modals, Close).
> `lib/useToday.ts` keeps "today" fresh on Home, Quests, Settings and activity history: it updates
> when the app comes to the front and at midnight, so a screen left open overnight moves to the new
> day.
>
> **9.2 Accessibility.** Every touchable has a role and a label: three sheet backdrops lacked a role.
> The draggable rows have a fixed height (so dragging maps to rows), so their inputs cap text scaling
> at 1.3×, the plan's target; all other text scales freely. Theme contrast is tested (4.5:1). Still
> to check on the phone: TalkBack on the main screens, and 1.3× system text.
>
> **9.3 Performance.** `db/devSeed.ts` `seedYear` fills an empty install with a year of plausible use
> (12 activities, a check-in about 9 days in 10, answers, quests). `db/__tests__/performance.test.ts`
> times every screen's reads on it. In Node: Home 19 ms, Activities 1, history 2, check-in 1,
> Quests 0, backup 6. No caching is needed. Development builds have "Developer: add a year of sample
> data" at the bottom of Settings (empty installs only) to see it on the phone.
>
> **9.4 Assets.** Kept as supplied: `icon.png` is the 512 px Play Store icon and the adaptive
> foreground is the 432 px xxxhdpi image, which is the size Android's launcher draws. Expo recommends
> 1024 px for store listings; that only matters if the app goes on Play.
>
> **To finish M9 (you):** build and install the preview APK with `eas build --profile preview
> --platform android` (it bundles the JavaScript, so it runs without your PC). Clear the app's storage
> or uninstall the development build first if you want a fresh start, since both share the package
> name. Then live a full day with it and back up to Drive.

---

# Phase 2 — Deeper game

Start once the two weeks are done and the point values feel right. Re-read the doc's Gamification
section and your notes first, since real use may change these rules.

## M10 — Daily ratings, combos, comeback 🧪

- `rating.ts`: Rough (< 0), Steady (0–49), Good (50–99), Epic (100+), thresholds from settings.
- `scoreDay` gains the combo (3+ positives ×1.2, 5+ ×1.5, positive XP only) and the comeback bonus
  (the first positive activity earns double after a Rough day), each switchable in settings.
- The summary shows the rating and any bonus; Home shows the "Today: Good" chip.
- Tests: each threshold boundary; combo on and off; comeback only the day after a Rough day, and only
  on the first positive activity.

## M11 — Activity and clean streaks, shields 🧪

- `activityStreak(activity, entries, holidays, today)` ("Run: 6 days") and `cleanStreak` (days since a
  negative activity was last logged).
- Shields: one per 7 days of check-in streak, hold up to 2, used automatically on a missed day, never
  used during a holiday. Derived by replaying history in `checkInStreak`, so nothing can drift.
- The history screen's "6 days current streak" tile, the Home shield chip, clean streaks shown on
  Draining activities.

## M12 — Bounties and boss fights 🧪

- Bounty +5% of base per undone day (not holidays), capped at double; "worth 45% more" on cards and Home.
- Boss after 14 days: the terracotta card from the design ("Big one · 16 days"), a segmented health bar
  that drops a segment per step, "Next tiny step", **Did that step**, **Split**. Defeat pays the large
  drop and awards a badge (M13).
- Deadlines: a quest past its deadline asks at the next check-in whether to reschedule or split it, with
  no penalty (no design, see M0).

## M13 — Achievements 🧪

- A closed list in `domain/achievements.ts` with a pure `earned(history)` check each: First Check-in,
  7-Day Streak, 30-Day Streak, First Boss Defeated, Epic Week (5 Epic days in 7), Night Owl Tamed (30
  clean days). Migration adds `achievements(key, earned_at)`.
- Checked after each save; a new badge shows in the summary. The Stats "4 of 7 badges earned" tile uses
  the count (M14). The badge list screen needs a design.

**Phase 2 done when:** each mechanic works on the phone and you've judged its effect on a week of real
use.

---

# Phase 3 — Polish and insight

## M14 — Stats ("Looking back")

Design: `life-quest-6-stats.png`.

- Headline: "21 good days in November", "6 of them Epic. Only 3 rough ones."
- Month dot grid: one dot per day, coloured by rating and sized by XP, with the legend (Rough, Steady,
  Good, Epic). Empty days are small dots.
- "XP each week": an area chart over about eight weeks, with "275 this week" and the date range. Follow
  the `dataviz` skill for colours and marks. Use `react-native-svg` (an Expo-recommended package) rather
  than a chart library, unless the docs suggest otherwise.
- Tiles: check-in streak, best streak ever, the top activity streak ("6 days running in a row"), badges
  earned.

## M15 — Weekly quests 🧪

Every Monday, 2–3 challenges built from your own activities ("Run 3 times", "No doomscrolling for 5
days"), with bonus XP and one reroll a week. A pure generator, seeded by the week so it's stable and
testable, plus a migration for `weekly_quests`. Needs a design.

## M16 — Titles and themes

A new colour theme unlocks every 5 levels, chosen in Settings, as a variant in `tokens.ts` with
contrast tests. Needs a design for the themes and the unlock moment.

## M17 — Message pools and category defaults

Several messages per activity, picked at random without repeating the last one. A default message per
category, used when an activity has none. Editor changes need a design.

## M18 — Back-fill and snooze 🔧

- Back-fill yesterday the next morning if it was missed (decide the cut-off in `decisions.md`, for
  example until you check in today). Back-filling counts for the streak.
- Snooze actions on the notification (15 min, 1 hour; length from settings). Verify they work with the
  app closed.

## M19 — Home-screen widget 🔧

Level, streak and a check-in shortcut. Research the current Expo approach first (it needs native code
and a config plugin) and record the choice in `decisions.md`.

---

## Completion checklist

- [x] M0 decisions recorded, and each design gap answered
- [x] M1 scaffold, theme, copy file, database foundation, navigation shell, CI green
- [x] M2 game rules tested (dates, XP and levels, day XP, streak, holidays, quests, check-in schema)
- [x] M3 activities, follow-up questions, archive, history
- [x] M4 first launch
- [x] M5 daily check-in with messages, follow-ups, quests, summary, level-up
- [x] M6 Quest Board basics
- [x] M7 Home, with suggestions from your own activities
- [x] M8 reminder, holiday mode, backup and restore
- [ ] M9 hardening, preview build on the phone, two weeks of daily use started
- [ ] Phase 2: M10 ratings and combos · M11 streaks and shields · M12 bounties and bosses · M13 achievements
- [ ] Phase 3: M14 stats · M15 weekly quests · M16 titles and themes · M17 message pools · M18 back-fill and snooze · M19 widget
