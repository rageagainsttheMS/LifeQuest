# Decisions

One short entry per decision, newest at the bottom. Each names the build plan milestone it affects.

## M0 — Open questions

**Default check-in time (29 Nov 2026).** 9:00 pm. Onboarding pre-fills it and you can change it there or
in Settings. Affects M4 and M8.

**XP for a typical good day (29 Nov 2026).** About 60 to 80 XP. With `100 + 50 × level` XP per level,
level 1→2 (150 XP) takes about two good days and level 10→11 (600 XP) about a week. This fits the
"Good day starts at 50" default. Revisit the point values after the two weeks of daily use (M9).
Affects M2 and M10.

**Home-screen widget (29 Nov 2026).** Not in the MVP. It stays in Phase 3 (M19).

**Holiday mode (29 Nov 2026).** In the MVP. The product doc lists it as one of the five core features,
though the roadmap box leaves it out. It is built in M8, with the streak rules in M2.

**Follow-up questions and activity history (29 Nov 2026).** In the MVP, as part of custom activities
(M3). The history screen's current-streak tile waits for activity streaks in Phase 2 (M11).

The rest of the M0 table was settled on 29 Nov 2026 by taking the plan's recommended answers:

**Titles on Home.** The title text ("Apprentice") shows in the MVP, because the Home design leads with
it. Colour themes stay in Phase 3. Affects M7 and M16.

**Positive/negative wording.** The UI says **Nourishing / Draining**, as in the design. The domain
calls them positive and negative. Affects M3.

**Repeatable.** Once a day only in the MVP. The column exists, so "several times a day" can be added
later. Affects M3 and M5.

**Editing a check-in after saving.** Today's check-in can be reopened and changed until midnight. It
replaces that day's XP ledger row, recalculated from the total before it. Older days are final;
back-fill (M18) is for missed days only. Affects M5.

**Combo multiplier.** Applies to positive XP only, so a combo never makes a slip cost more. The day's
rating uses raw net points before any multiplier. Affects M10.

**Comeback bonus.** Doubles the first positive activity ticked in that check-in (stored order).
Affects M10.

**Quest partial credit and steps.** A quest split into N steps pays `base ÷ N` per finished step. The
bounty is paid only on the final step, so finishing stays the big moment. "Did a piece of it" on a
quest with no steps asks you to split it, and the piece you did becomes step 1. Affects M6 and M12.

**Quest bounty.** +5% of base per undone day, holiday days excluded, capped at +100% (double). It
matches the Quest Board design: base 60 at 9 days is 87 XP ("45% more"), at 16 days 108. Affects M12.

**Boss quests.** A quest older than 14 days becomes a boss, counted in calendar days including
holidays. Boss health is steps left ÷ steps total. Affects M12.

**Streak and today.** Today never breaks the streak until it's over. A past day with no check-in that
isn't a holiday breaks it, or uses a shield once shields exist (Phase 2). Affects M2.

**Your name on Home.** Onboarding asks for a first name (one extra field), editable in Settings.
Affects M4 and M8.

**Fonts.** Nunito (rounded sans, closest to the designs) via `@expo-google-fonts/nunito`, weights 400,
600, 700 and 800. Check it against the PNGs before committing to it. Affects M1.

**App name, package and scheme.** "Life Quest" (working name), package `com.williamw.lifequest`, scheme
`lifequest`. The package can't change once the app is on Play, so revisit before any Play upload.
Affects M1 and M9.

**Crash reporting.** No Sentry. It would send data off the phone, against "data stays on the phone".
Add it later only if crashes you can't reproduce become a problem. Affects M9.

**Android Auto Backup.** Left on (Android's default). It backs up to your own Google account and is a
safety net under the manual backup. It isn't guaranteed (it runs about daily, needs backup on in the
phone's settings, and may not restore a side-loaded APK), so the manual backup stays the reliable way.
Affects M8.

**Haptics.** Yes, on check-in and level-up, with `expo-haptics`. Allow the `VIBRATE` permission,
which Cupping blocks. Affects M5.

**Screens with no design (29 Nov 2026).** Build them in the style of the seven designs (colours, type,
round cards, pill buttons), as Cupping did for its safety screens, and review each on the phone. This
covers the screens listed in the build plan's M0: onboarding, the check-in quest step, the Draining
warning popup, the day summary and level-up, the quest add/edit, split and missed-deadline sheets, the
full activities list and category management, the backup and restore confirmation, and the Phase 2 and
3 screens. Treat this as the approval `CLAUDE.md` asks for, for these screens only. Any other screen
without a design still needs asking first.

**Ending a holiday early (30 Nov 2026).** "End holiday now" on a day makes that day a normal day
again: check-ins are expected from today, and today's check-in counts for the streak. A holiday
ended before it starts is cancelled. Affects M2 and M8.

**Greeting after midnight (30 Nov 2026).** Midnight to 5 am still says "Good evening", since that's
the end of your day rather than the start of the next. Morning is 5 am to noon, afternoon noon to 5 pm.
Affects M7.

**Suggestions on Home (30 Nov 2026).** Added to the MVP (M7). Home suggests up to three of your own
Nourishing activities you haven't done today, longest since last done first. Only your own
activities, never built-in ideas, to keep "no preset habits". Added to the Product Design doc as core
feature 5. Its roadmap diagram still lists the MVP without it.

**Haptics without VIBRATE (30 Nov 2026).** Replaces the M0 entry above. Haptics use
`performAndroidHapticsAsync`, Android's own haptic feedback, which Expo's docs recommend over the
vibrator and which needs no `VIBRATE` permission. So `VIBRATE` stays blocked. Affects M5.

**Reopening today's check-in and quests (30 Nov 2026).** Reopening today's check-in changes its
activities and answers. Quests answered earlier that day stay answered: they aren't asked again, and
their XP isn't paid twice. This replaces the M2 note about re-asking the same quests. Affects M5.

**A check-in started before midnight (30 Nov 2026).** The day is fixed when the check-in opens, so
finishing it at 12:05 am saves the day before. The draft is kept until it's saved or a new day
starts. Affects M5.

**Quest step rewards follow what's left (30 Nov 2026).** Replaces the "base ÷ N per step" part of
the M0 quest entry. Each quest tracks the base reward already paid for steps (`xpPaid`, from its
step events). The next step pays what's left, split evenly over the unfinished steps; the last step,
or Done, pays the rest. So adding, removing or renaming steps part-way, or changing the reward, can't
make a quest pay more or less than its reward. With no edits it's the same as base ÷ N. Lowering the
reward below what was already paid leaves nothing more to pay (never negative). M12's bounty is paid
on top, only on finishing. Affects M5, M6 and M12.

**Quest Board actions (30 Nov 2026).** A new quest from the quick-add field is worth 50 XP; edit it
to change that (steps of 10, up to 500). "Did that step" and "Mark it done" on the board pay at once
and count as that quest's progress for the day, so tonight's check-in doesn't ask about it again.
They don't move the nightly rotation. "Remove from the board" archives the quest: XP it already paid
stays. Affects M6.

**Home details (30 Nov 2026).** The Stats button is hidden until M14, so Home never leads to a
placeholder. "Waiting for you" shows the two quests you've put off longest. A quest older than 14 days
gets the red dot (the "Big one" of M12), others amber. The "checked in" and "on holiday" versions of
the check-in card have no design, so they reuse the green card and the amber holiday colours. Affects
M7.

**Reminders and holidays (30 Nov 2026).** The next 14 reminders are scheduled as separate dates
(not one repeating alarm), so holidays and finished check-ins can be skipped. A holiday longer than
the window still leaves reminders queued for after it. Delivery is Android's "best effort"
(`setExactAndAllowWhileIdle`), so it may be a few minutes late. Asking for the exact-alarm permission
isn't worth it for a daily nudge. Holidays start today or later (a past start would rewrite the
streak), run at most 60 days, and can't overlap. Switching holiday mode on starts a week from today.
Affects M8.

**Backup format (30 Nov 2026).** One JSON file: `{ app: "lifequest", schemaVersion, exportedAt,
tables }`, every table except drafts. Restoring checks the app name, refuses a newer schema, allows
only known tables and columns (they go into SQL), and replaces everything in one transaction, so a
bad file changes nothing. Older backups restore into today's tables, because migrations only add
tables and columns. A future migration that reshapes data must also convert old backups. Affects M8.

**INTERNET permission (30 Nov 2026).** Still in the manifest: Expo adds it, and development builds
need it to load code from your PC. The app itself never uses the network. M9 decides whether to block
it in preview and production builds. Affects M9.

**INTERNET blocked in daily builds (30 Nov 2026).** Replaces the M8 note above. Preview and
production builds remove `android.permission.INTERNET` (chosen by `EAS_BUILD_PROFILE` in
`app.config.ts`). The app never uses the network, so this proves "data stays on the phone".
Development builds keep it to load code from your PC. Sharing a backup still works: the share sheet
hands the file to the app you pick, which does the uploading. Affects M9.

**Performance (30 Nov 2026).** Measured with a seeded year (`seedYear`, about 330 check-ins): every
screen's reads take 0–19 ms in Node. No caching or derived tables are needed. Re-measure on the phone
with the developer seed button. Affects M9.

**Distribution.** Side-load the `preview` APK for the MVP. It's for one person, and Play's closed-test
rule (12 testers for 14 days) doesn't fit. Revisit if you want to share the app. Affects M9.

## After M9 — first feedback from the phone

**Keyboard (30 Nov 2026).** Android draws edge to edge, so the screen no longer shrinks for the
keyboard and fields near the bottom were hidden while typing. Added `react-native-keyboard-controller`
(the library Expo recommends, bundled with SDK 58): scrolling screens with text fields use its
`KeyboardAwareScrollView`, which keeps the field and its cursor above the keyboard, and the sheets
and check-in popup move up by the keyboard's height. It's a native module, so it needs a new build.
Affects M3, M4, M5, M6 and M8.

**Suggestions as a carousel (30 Nov 2026).** "Still time today" on Home is now a row of cards you
swipe through, with the next card peeking in, and shows up to 12 ideas instead of 3. Same order as
before: longest since last done first. Affects M7.

**Notes on follow-up questions (30 Nov 2026).** Every follow-up question takes an optional
free-text note (up to 300 characters) as well as, or instead of, Yes/No, so there's no question type
to choose. Migration `0003_answer_notes` rebuilds `follow_up_answers` with `answer` nullable and a
`note` column; each row needs one or the other. The activity's history shows notes under each day.
The yes-rate counts only Yes/No answers, so a note alone doesn't count for or against it. Older
backups and drafts load unchanged. Affects M3 and M5.

**Morning nudge (9 Dec 2026).** A second daily notification: "Morning! Have a look at some
positive activities and quests you can do today." On by default at 9:00 am, with an on/off switch
and time in Settings. It follows the same rules as the evening reminder: the next 14 mornings are
scheduled as separate dates and holiday days are skipped. Checking in doesn't skip it. It has its
own Android channel ("Morning nudge"), so it can be silenced on its own. Tapping it opens Home.
No design exists for the Settings row; it follows the screen's existing card style. Affects M8.

**EAS Update turned on (9 Dec 2026).** Replaces "INTERNET blocked in daily builds" above. Builds
now check Expo's update server on launch and download new JavaScript, so changes that don't add
native code ship with `eas update --channel preview` instead of a new build. This needs the
`INTERNET` permission, so preview and production builds keep it again. The app's own code still
never sends your data anywhere: the only network traffic is the update check. `runtimeVersion`
follows the app version, so bump `version` in `app.config.ts` whenever a change needs a new build;
an old build then ignores updates it can't run. Affects M9.
