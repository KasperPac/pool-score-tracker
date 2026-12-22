# Test script: Pool Score Tracker, outcome 1 (a rivalry you can log at the table)

Written by QA on 20 Dec 2026 (KAS-1544), before anything is built, from the 16 acceptance checks in the `pitch` document on KAS-1541 (revision 1), word for word, and the five "won by" values. Project Library: `project-library` on KAS-1539, revision 3, sources S1 and S3 (mandatory) and S2 (reference). No code, design rules or test copy exist yet. The Engineer copies this file to `docs/test-scripts/<CODE>.md` on the branch and writes each `automated` test named here. The names are suggestions; the completion report maps each step to the real test name.

**Revision 2 (20 Dec 2026, KAS-1552):** steps for **check 2** and **check 7** rewritten to the wording the Product Manager gave on KAS-1549 (04:15 UTC) and the Delivery Manager accepted. Check 2: A types the rival's name when starting the rivalry, the page shows "You v <that name>" and A logs games before anyone joins; B then sees those games and their own account name. Check 7: 9-ball has its own five "won by" choices, and each view's breakdown uses its own list. Knock-on only: steps 3.1 and 3.2 are now run inside step 2.1a (before B joins; their content is unchanged); G7's "won by" is now "sank the 9-ball" (clean black isn't a 9-ball choice), so the 9-ball "won by" numbers in 9.3 and 10.3 name it instead of clean black. No other check's steps or numbers change. New open points O11 and O12.

**Revision 3 (20 Dec 2026, KAS-1561):** adds the **19 interface checks** from the approved screens (`design-spec` on KAS-1551, revision 84279e31, section "Acceptance checks for the interface"; Project Library on KAS-1539 revision 10, source S10, approved by Kasper on the mockup card, 04:58 UTC). They are numbered **I1 to I19** here, so they don't clash with the pitch's checks 1 to 16. New steps: **19.1 to 19.19** (one per interface check), **18.2 and 18.3** (side-by-side with the approved pictures, and the approved wording), and **18.1** rewritten now that a design system exists. The pitch's checks keep their steps; these steps are made **more exact** by an interface check, and say so with "(more exact, I<n>)": 2.1, 2.2, 2.3, 2.5, 3.2, 3.4, 4.1, 4.2, 6.1, 7.1, 7.3, 9.1 to 9.5, 10.1, 10.3, 11.3, 12.1, 13.1, 14.1, 16.1, 17.2. No game, venue or score number changes. One new player-free rivalry, **R3** ("You v Sam", never joined), for the three-venue sheet (I3). Open points O1, O4, O5, O6, O10 are now settled by the Delivery Manager, and O11 and O12 by the approved screens; new O13 (the not-saved message for a server error).

**Revision 4 (22 Dec 2026, KAS-1723):** adds **PST-1b, one-tap game logging** (Kasper, 22 Dec 2026 02:19 UTC on KAS-1539), as the section "PST-1b: one-tap game logging", checks **T1 to T7**, steps **20.1 to 20.17**. PST-1b replaces outcome 1's check 3 and the parts of checks 4 and 8 that made pub, game type and "won by" required. The older steps that counted taps, timed a log with a stopwatch, opened a sheet to log, or needed a pub or "won by" before a game counted are marked **"Changed by PST-1b"**, with what now applies: 3.1 to 3.4, 4.1, 4.2, 5.1, 7.1 to 7.3, 14.1, 14.2, 16.2, 16.3, 18.2, 19.1 to 19.4, 19.12, 19.13. The R1 to R3 game tables and every number in them are unchanged: those games still have all their details, now filled in after the tap. New rivalry **R4** and player **E** for PST-1b. New open points O14 to O16; O2 and O10 are superseded.

**Revision 5 (22 Dec 2026, KAS-1771):** adds **PST-1c, type the score, reset and delete a rivalry** (Kasper's conditions to accept, 22 Dec 2026 05:11 UTC), as the section "PST-1c: type the score, reset and delete a rivalry", checks **P1 to P23** (the `pitch` on KAS-1769, revision 1, word for word), steps **21.0 to 21.27**. New rivalries **R5** (A and E), **R6** (A and "Sam", never joined), **R7** (A and D), and on live a scratch rivalry **RL** that QA makes and deletes in the run. No earlier step or number changes. New open points O17 to O19.

**Outcome (word for word):** A signed-in player starts a rivalry, invites their rival, and both log games at the table. Each sees the running score: overall, by venue and by how games were won, with 8-ball and 9-ball kept apart.

**The "won by" values (exact; revision 2 from KAS-1549):**
- **8-ball (five):** clean black; opponent potted the black early; opponent fouled on the black; opponent conceded; other.
- **9-ball (five):** sank the 9-ball; 9-ball on the break; opponent fouled three times in a row; opponent conceded; other.

"Opponent conceded" and "other" are in both lists. The other three of each list belong to that game type only.

**Out of scope (pitch no-gos):** nights and night winners, streaks, last 10 games, extras B to J, "race to N", maps, venue addresses, ratings, leagues, public profiles, anything paid. If any of these appears in the build it is a scope finding.

## Markers

- `automated`: a test in the repository that the Engineer writes (unit, API or browser), or a command QA runs on the checkout. QA runs it in the review and reads its assertions. A skipped test is not evidence.
- `manual`: QA does it in the real-use run, in headless Chromium (Playwright) on the branch's test copy, through the real interface, signed in as the player the step names. Each player has their own browser context (their "own phone"). Screenshots at the end of every step at desktop 1920 × 1080 and phone **375 × 812** (the checks name 375 px; this replaces the usual 390 × 844 for this product), named `<CODE>-step-<n>-<desktop|phone>-<pass|fail>.png`, plus one of every failure. Every server call answers without a 5xx (browser network log and the test copy's server log). axe (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on every distinct screen; Tab through each new screen by hand.
- `real-use`: used in the PST-1b section; the same as `manual` (QA, in the real-use run, through the real interface).
- `by a person`: needs a human or a real device the sandbox doesn't have (a stopwatch at human speed; Safari on a real iPhone; Chrome on a real Android phone). See open points O2 and O3.
- `live-safe`: can also run on the live site, as the QA players only, without creating accounts or touching anyone else's data. Anything a live-safe step creates (a game, a venue) is deleted by QA in the same run through the app. Needs live QA accounts and a QA rivalry (open point O5).

## Players and data (all made up)

| Player | Name shown | Role |
|---|---|---|
| **A** | Alex QA | starts rivalry R1 and R2 |
| **B** | Blair QA | A's rival in R1; A types the rival's name "Blair" when starting R1 (step 2.1); B joins by A's invite link |
| **C** | Casey QA | signed in, in no rivalry with A or B (checks 12 and 13) |
| **D** | Dana QA | A's rival in R2 (check 11) |

**On a player's own screen they are "You", on the left** (I7): wherever a step says a number or a game is "next to A's name", on A's phone that means next to "You" on the left, and on B's phone next to "Alex QA" on the right. The top bar reads "You v <the other player>". **Marks:** the player who started a rivalry has the red mark, the one who joined the yellow, on both phones (A red and B yellow in R1; A red and D yellow in R2).

**"Won by" wording on screen (approved screens):** the choices in the sheet name the player who lost, as seen by the viewer ("Blair QA fouled on the black" on A's phone when A won; "You fouled on the black" on A's phone when B won). In lists and the score they use the short forms. 8-ball: Clean black; Black potted early; Foul on the black; Conceded; Other. 9-ball: Sank the 9-ball; 9-ball on the break; Three fouls in a row; Conceded; Other.

Emails `<name>.pool-qa@example.test` (or the test copy's own QA accounts once they exist: open point O4). Passwords made up for the test copy only.

Venues (typed by the players, per rivalry): **The Royal**, **Kings Cue** (R1); **Corner Pocket** (R2); **The Royal**, **Coopers Arms**, **The Bowlo** (R3, A's scratch rivalry with a rival typed as "Sam" who never joins; step 19.3). Edge names in step 4.4: `O'Malley's Bar & Café`, and a 60-character name.

### The R1 game table (the tester's own tally; every score below comes from this)

| Game | Logged by | Winner | Venue | Type | Won by | Date |
|---|---|---|---|---|---|---|
| G1 | A | A | The Royal (typed new) | 8-ball | clean black | today |
| G2 | A | B | The Royal (picked) | 8-ball | opponent potted the black early | today |
| G3 | B | A | Kings Cue (typed new) | 8-ball | opponent fouled on the black | today |
| G4 | B | A | The Royal (picked) | 8-ball | clean black | today |
| G5 | A | B | Kings Cue (picked) | 8-ball | opponent conceded | today |
| G6 | A | A | typed `the royal` (lower case) | 8-ball | other | today |
| G7 | B | B | Kings Cue (picked) | **9-ball** | sank the 9-ball | today |

**Expected after G1 to G6 (8-ball view):** overall A 4, B 2. The Royal: A 3, B 1. Kings Cue: A 1, B 1. Won by, A: clean black 2, opponent fouled on the black 1, other 1, opponent potted the black early 0, opponent conceded 0. Won by, B: opponent potted the black early 1, opponent conceded 1, all others 0. 9-ball view: no games (0 and 0, or an empty state; not an error).

**Expected after G7:** 8-ball view unchanged. 9-ball view: overall A 0, B 1; Kings Cue A 0, B 1; won by B: sank the 9-ball 1; The Royal shows no 9-ball wins.

G1 and G2 are logged by A **before B joins** (step 2.1a). The tallies don't depend on when they were logged.

## Steps

### Set-up

**0.1** Open the test copy and prove it runs the reviewed commit (how depends on open point O1). Check that the settings and database changes the PR's Environment section lists are applied. `manual`.

**0.2** Repository checks on `origin/main` and the branch: install from the lockfile without install scripts, type-check, lint, unit and browser tests; counts compared. `automated`.

**0.3** Grep the branch for ad, tracking or analytics scripts and packages (e.g. `adsbygoogle`, `googlesyndication`, `doubleclick`, `googletagmanager`, `gtag(`, `amazon-adsystem`, `carbonads`, `facebook.net`). Expected: none. Any analytics the team chose is listed in the PR and serves no ads. `automated` (check 15).

### Check 1: sign up, sign out, sign in

**1.1** Check 1. A new visitor opens the home page, chooses sign up, enters A's email and a password, and submits. Expected: signed in (or, if the app confirms email first, open point O4); the rivalry list shows an empty state that says there are no rivalries yet and how to start one. No error, no other player's data. `manual`; `automated`: `auth › sign up lands on an empty rivalry list`.

**1.2** Check 1. A signs out. Expected: the sign-in page; pressing the browser's Back button does not show the rivalry list or any data (it shows sign-in or redirects there). `manual`; `automated`: `auth › sign out clears the session`. `live-safe` (with A's live QA account).

**1.3** Check 1. A signs back in with the same email and password. Expected: the same empty rivalry list. `manual`; `automated`: `auth › sign in shows own rivalries`. `live-safe` (the list shows the QA rivalry instead of empty).

**1.4** Failure paths: sign up with a malformed email (`alex@`), with an empty password, with a password below the app's minimum, and with A's email again; sign in with A's email and a wrong password, and with an unknown email. Expected: each refused with a plain message that names the real problem (an already-used email is not reported as "wrong password"; a wrong password does not say whether the email exists if the team chose that, but must not be a server error). No 5xx. `manual`; `automated`: `auth › bad sign-up and sign-in input is refused with a message`.

### Check 2: create a rivalry, invite, accept

**2.1** Check 2. A creates a rivalry (R1) and, when asked for the rival's name, types **Blair** (deliberately not B's account name, Blair QA, so the swap in 2.2 can be seen). Expected: R1 opens and shows **"You v Blair"** in the top bar, with the line **"Blair hasn't joined yet. You can log games now; Blair sees them after joining."**; no games (0 and 0, step 19.11), and an invite link A can copy or share. An empty or spaces-only rival name is refused at the field with "Type your rival's name, so the score can say who you're playing.", not a server error. (More exact, I6, I11.) (In 11.1, A types **Dana** for R2 the same way.) `manual`; `automated`: `rivalry › create asks the rival's name and gives an invite link`.

**2.1a** Check 2, logging before anyone joins. B has not opened the link yet. A runs **step 3.1 (G1) and step 3.2 (G2)** now, on R1, exactly as written there. Expected, on top of what 3.1 and 3.2 expect: the winner choice offers A and **Blair**; G2's winner shows as Blair; the page still shows "You v Blair"; the score shows A 1, Blair 1; The Royal A 1, Blair 1. Nothing asks A to wait for the rival to join. `manual`; `automated`: `rivalry › games can be logged before the rival joins`.

**2.2** Check 2. B, in a fresh signed-out browser (their own phone, 375 px), opens A's invite link. Expected: B is asked to sign up or sign in and is told who invited them (A's name) and to what; no games or venues are shown before B accepts. B signs up with B's email and the account name **Blair QA** (at sign-up, which asks for name, email and password; O11 settled), then accepts. Expected: B lands on R1 showing both players: **"You v Alex QA"** in the top bar, B as "You" on the left and Alex QA on the right (more exact, I6, I7), and nowhere the typed "Blair", and **G1 and G2 exactly as A logged them** (date, winner, venue, type, won by), with G2 shown as B's win ("You won" on B's phone); score A 1, B 1; The Royal A 1, B 1. `manual`; `automated`: `invite › new player signs up from the link, accepts and sees the games already logged`.

**2.3** Check 2. A refreshes R1. Expected: A's top bar reads **"You v Blair QA"** and the "hasn't joined yet" line is gone (more exact, I6); the typed "Blair" no longer appears anywhere on R1 (heading, winner choices, games list, score table) or in A's rivalry list; G1 and G2 unchanged, G2's winner Blair QA; R1 is in both A's and B's rivalry lists, once each. `manual`; `automated`: `invite › both players see the rivalry with both names, the rival's from their account`. `live-safe` (view only).

**2.4** Check 2 and the privacy promise (Q11). A opens their own invite link. Expected: A can't become their own rival (a plain message or straight to R1); R1 still has exactly two players. `manual`.

**2.5** Check 2 and Q11. After B accepted, C (signed in) opens the same invite link. Expected: refused with "This invite has already been used" and where to get a new one; C is not added, and C sees none of R1's names, games, venues or score, including in the top bar and the page title (more exact, I15; step 19.15); R1 still has exactly A and B. A malformed or made-up invite link gives a plain "not found", not a server error. `manual`; `automated`: `invite › a used link can't add a third player` (open point O6).

### Check 3: log a game in 5 taps, under 10 seconds (375 px phone)

Steps 3.1 and 3.2 are run inside step 2.1a, before B joins; until then "B" in them is the rival shown as Blair.

**3.1** Check 3 and check 4 (first part). A, at 375 × 812, on R1, logs G1: winner A, types the new venue "The Royal", won by "clean black". Before saving, check that today's date and 8-ball are already chosen. Expected: G1 shows in R1's games with today's date, 8-ball, The Royal, clean black, winner Alex QA; the score shows A 1, B 0. `manual`. **Changed by PST-1b:** A logs G1 with one tap on "I won"; the score shows A 1, B 0 at once (T1). The venue and "won by" are then filled in the details on the same page (T2); 8-ball is the default shown there (T3). Today's date still applies.

**3.2** Check 3. A logs G2 from the R1 page, picking The Royal from the list. Count every tap (Playwright click or tap) from the rivalry page until the game shows as logged, saving included; no typing. Expected: **5 taps or fewer** (the pitch); exactly, **3 taps**: "Blair won", the "won by" choice, **Save game** (more exact, I1, step 19.1). The sheet opened with Blair chosen, today's date, 8-ball and **The Royal** (G1's venue) already chosen (I2); no sideways scrolling and every control fully on screen at 375 px; each tap target at least **44 × 44** CSS px (more exact, I17). Record the tap count and the scripted time. `manual`; `automated`: `log game › phone flow takes at most 5 taps with today and 8-ball preset`. **Changed by PST-1b:** the tap count is no longer the measure. G2 is logged by **one** tap on "Blair won" (T1, 20.1); The Royal and "potted the black early" are then chosen in the details (T2). The sheet, its presets and "Save game" are replaced by the details on the page; the 44 × 44 targets and no sideways scroll still apply to the details (20.15). The 5-tap and 3-tap expectations are withdrawn.

**3.3** Check 3, the stopwatch. A person on a phone at the table (or a 375 px phone) logs one game from the rivalry page, picking a known venue, with a stopwatch. Expected: under 10 seconds, three tries, every try under 10 s. `by a person` (open point O2). QA's scripted run in 3.2 is supporting evidence only, not this check. **Changed by PST-1b:** **replaced.** The stopwatch, "under 10 seconds" and "3 or 4 taps" are withdrawn. Now: one tap, the score changes at once, the page doesn't move (20.1, 20.2), and on real phones 20.17.

**3.4** Failure paths: try to save a game with no "won by", and (in a rivalry with no venue yet, R3 before its first game) with no venue. The sheet always opens with a winner chosen, so "no winner" can't be reached through the screens; it is covered by the automated test. Expected (more exact, I4): before a "won by" is chosen the foot of the sheet reads **"Pick how it was won."** (with no venue too: **"Pick where, and how it was won."**); **Save game** stays live, and pressing it saves nothing; the score is unchanged. `manual`; `automated`: `log game › required fields are checked`. **Changed by PST-1b:** **withdrawn.** Nothing is required: a game with no venue and no "won by" is logged and counted (20.4, 20.7, 20.11). The "Pick how it was won." prompt as a block on saving no longer applies.

### Check 4: venues are remembered, capitals don't make a second one

**4.1** Check 4. B, on R1, logs G3 (winner A, types the new venue "Kings Cue", opponent fouled on the black), then G4 (winner A, picks **The Royal**, clean black). Expected: when B starts G4 the venue list offers both The Royal and Kings Cue, and the sheet opens with **Kings Cue** (G3's venue) already chosen, so B taps The Royal (more exact, I2); both games show. `manual`; `automated`: `venues › a typed venue is offered next time`. **Changed by PST-1b:** each game is logged by one tap; the venue is typed or picked in the details. The details must **not** record the last game's venue unless B taps it (T2: leaving them logs nothing extra; open point O15). The remembered venues and the list expectations are unchanged.

**4.2** Check 4. A logs G5 (winner B, picks Kings Cue, opponent conceded), counting taps: the sheet opens with The Royal (G4's venue), so G5 takes exactly **4 taps** ("Blair QA won", Kings Cue, "You conceded", Save game) (more exact, I1, I2). Then G6 (winner A, **types** `the royal` in lower case, other). Expected: G6 is saved against the existing venue (shown as The Royal); the venue list still has exactly two entries, The Royal and Kings Cue; the score-by-venue table has one Royal row. Repeat the typing with `THE ROYAL` and ` The Royal ` (spaces around) in the form, then cancel: the form offers the existing venue rather than a new one. `manual`; `automated`: `venues › names match regardless of capitals and surrounding spaces`. **Changed by PST-1b:** the 4-tap count is withdrawn: G5 is one tap, then Kings Cue and "You conceded" in the details. The capitals and spaces expectations are unchanged.

**4.3** Check 4, separation (check 11 completes it): the venue list belongs to the rivalry. Checked in 11.2.

**4.4** Edge input: in a scratch game (deleted afterwards), type the venue `O'Malley's Bar & Café` and a 60-character name. Expected: shown exactly as typed (no `?`, `&amp;` or broken characters) in the form, the game list and the score table, on both desktop and phone, without breaking the layout. An empty or spaces-only venue is refused. Delete the scratch game and confirm its venue does not distort scores. `manual`.

### Check 5: the rival sees it within 5 seconds

**5.1** Check 5. A and B both have R1 open on their own phones (two browser contexts). A logs a game (this can be G5 in 4.2). Start a timer when A's screen shows the game as logged; B refreshes R1. Expected: within 5 seconds of A's save, B's refreshed page shows the new game and the new score. Record the time. `manual`; `automated`: `sync › the rival's reload shows a new game`. `live-safe` (QA rivalry; the game is deleted afterwards). **Changed by PST-1b:** the timer starts at A's tap (A no longer sees a separate "logged" moment); B's refresh within 5 seconds of the tap shows the game.

### Check 6: the score page matches the tally

**6.1** Check 6. After G1 to G6, A opens R1's score page, 8-ball view. Expected, every number: overall A 4, B 2; The Royal A 3, B 1; Kings Cue A 1, B 1; won by for A: clean black 2, opponent potted the black early 0, opponent fouled on the black 1, opponent conceded 0, other 1; for B: clean black 0, opponent potted the black early 1, opponent fouled on the black 0, opponent conceded 1, other 0 (more exact, I10 and the approved score page: all five ways are listed, each zero shown as **0**, not a dash or left out). Each number is next to the right player (on A's phone, A is "You" on the left; I7). `manual`; `automated`: `score › overall, by venue and by won-by from a known game set`.

**6.2** Check 6. B opens the same score page. Expected: the same numbers. `manual`. `live-safe` (view of the QA rivalry's numbers against a tally QA keeps).

**6.3** Calculation edge cases (unit level): a rivalry with no games (zeros or an empty state, no error, no divide-by-zero "NaN%" if win rates are shown); one game; 200 games across 10 venues, every "won by" value and both types, where the totals equal the counts and every game is counted (no page-size cut-off). `automated`: `score › empty, single and 200-game rivalries`.

### Check 7: 8-ball and 9-ball kept apart

**7.1** Check 7. B opens the log-game form on R1 and chooses **9-ball**. Expected: the "won by" choices are exactly the five 9-ball ones, as B sees them with B as winner (more exact, I5): **Sank the 9-ball; 9-ball on the break; Alex QA fouled three times in a row; Alex QA conceded; Other**; none of clean black, opponent potted the black early or opponent fouled on the black. B logs G7 (winner B, Kings Cue, **sank the 9-ball**). Expected, 9-ball view: overall A 0, B 1; Kings Cue A 0, B 1; The Royal no 9-ball wins; its "won by" breakdown lists the five 9-ball choices and no 8-ball-only one: B sank the 9-ball 1, everything else 0; A all 0. 8-ball view: exactly as in 6.1, its breakdown listing the five 8-ball choices and no 9-ball-only one. `manual`; `automated`: `score › a 9-ball game counts only in the 9-ball view`, `score › each view's won-by breakdown uses its own list`. **Changed by PST-1b:** B logs G7 with one tap on "I won", then chooses 9-ball and "Sank the 9-ball" in the details; the choices and every number are unchanged.

**7.2** Check 7, the reverse: the 9-ball view before G7 showed no wins (6.1 records it); after G7 the 8-ball numbers still match 6.1, so none of G1 to G6 count in 9-ball. A opens the log-game form with **8-ball** chosen: the "won by" choices are exactly the five 8-ball ones, none of sank the 9-ball, 9-ball on the break or opponent fouled three times in a row; A cancels, nothing saved. If the build also has an "all games" view, it shows A 4, B 3 and is labelled clearly (open point O7). `manual`; `automated`: `log game › won-by choices follow the game type`. **Changed by PST-1b:** "opens the log-game form with 8-ball" means the details after a scratch tap with 8-ball chosen; the scratch game is deleted, not cancelled.

**7.3** Check 7, switching and bad input. In the log-game form A chooses 8-ball and "clean black", then switches to 9-ball. Expected (more exact, I5): "clean black" is **cleared**, the foot reads "Pick how it was won." again, and only the 9-ball list shows; the form can't save a 9-ball game won by "clean black". The same the other way: 9-ball and "9-ball on the break", then 8-ball. "Conceded" is **cleared too** when the type changes, although it is in both lists. A cancels; nothing saved, scores as in 7.1. A save request for a 9-ball game won by "clean black", and an 8-ball game won by "sank the 9-ball" (sent as A, copied from A's network log with the value changed), is refused with a 4xx and saves nothing; no 5xx. B opens G7's edit form: 9-ball, with the 9-ball list and "sank the 9-ball" chosen; B cancels. `manual`; `automated`: `log game › a won-by from the other game type is refused`. **Changed by PST-1b:** the switching is done in the details of a scratch game (deleted afterwards) rather than a form that is cancelled; "can't save a 9-ball game won by clean black" means the details can't record that pair. The 4xx for a crafted request and G7's edit expectations are unchanged.

### Check 8: change a game's date to an earlier day

**8.1** Check 8. A edits G3 and changes its date to three days before today. Expected: G3 now shows under that earlier day in the games list (in date order), not under today; every score number is unchanged (8-ball and 9-ball as in 7.1). B, on refresh, sees G3 on the earlier day too. `manual`; `automated`: `edit › an earlier date moves the game to that day`.

**8.2** Edge: the date picker on phone at 375 px is usable; choosing a future date is either refused with a plain message or allowed and shown on that day (open point O8). `manual`.

### Check 9: either player edits; score updates; "edited by"

Starting from the table after G7 (and G3's new date):

**9.1** Check 9, winner. B edits G4's winner from A to B. Expected (8-ball): overall A 3, B 3; The Royal A 2, B 2; Kings Cue A 1, B 1; won by A: clean black 1, fouled on the black 1, other 1; B: clean black 1, potted the black early 1, conceded 1. G4 shows **"edited by you"** on B's phone (more exact, I14). A refreshes: same numbers and **"edited by Blair QA"**. `manual`; `automated`: `edit › changing the winner moves the win and marks edited by`.

**9.2** Check 9, venue. A edits G6's venue from The Royal to Kings Cue (picked). Expected (8-ball): overall A 3, B 3; The Royal A 1, B 2; Kings Cue A 2, B 1; won by unchanged from 9.1. G6 shows "edited by you" on A's phone; B sees "edited by Alex QA" after refresh (more exact, I14). `manual`; `automated`: `edit › changing the venue moves the win between venues`.

**9.3** Check 9, type. B edits G5's type from 8-ball to 9-ball. Expected: 8-ball: overall A 3, B 2; The Royal A 1, B 2; Kings Cue A 2, B 0; won by B: clean black 1, potted the black early 1, conceded 0. 9-ball: overall A 0, B 2; Kings Cue A 0, B 2; won by B: sank the 9-ball 1, conceded 1. G5 shows "edited by you" on B's phone and "edited by Blair QA" on A's (more exact, I14). `manual`; `automated`: `edit › changing the type moves the game between views`.

**9.4** Check 9, won by. A edits G1's "won by" from clean black to opponent conceded. Expected (8-ball): overall and venues as 9.3; won by A: clean black 0, opponent fouled on the black 1, opponent conceded 1, other 1; B unchanged. G1 shows "edited by you" on A's phone and "edited by Alex QA" on B's (more exact, I14). `manual`; `automated`: `edit › changing won-by moves the count`.

**9.5** Check 9: an edited game edited again by the other player shows the latest editor's name (e.g. B edits G1's date back and forth, then it shows "edited by you" on B's phone and "edited by Blair QA" on A's; more exact, I14); an unedited game shows no "edited by". `manual`.

### Check 10: delete, and Undo

**10.1** Check 10. A deletes G2 (B, The Royal, 8-ball, potted the black early). Expected: no confirm step (pitch); G2 disappears from A's list at once; 8-ball overall A 3, B 1; The Royal A 1, B 1; won by B: potted the black early 0. A bar reads **"Game deleted"** with **Undo** (more exact, I13; step 19.13). A presses **Undo straight away**. Expected: G2 is back with its own date, winner, venue, type and won by; the numbers are back to 9.4's. `manual`; `automated`: `delete › undo straight after restores the game`.

**10.2** Check 10. B refreshes after 10.1. Expected: G2 is there and the numbers equal 9.4's (the delete and undo leave nothing behind). `manual`.

**10.3** Check 10. B deletes G7 (9-ball) and does not undo; wait until the "Game deleted" bar has gone (about 8 seconds; more exact, I13). Expected for B, then for A after refresh: G7 is gone from the games list and from every score: 9-ball overall A 0, B 1 (G5 only); Kings Cue A 0, B 1; won by B: conceded 1, sank the 9-ball 0; 8-ball unchanged. Refreshing again does not bring it back. `manual`; `automated`: `delete › a deleted game leaves every score`. `live-safe` (on a game QA logged in the same run).

**10.4** Check 10: B deletes a game, then A (on another phone) has the deleted game still on screen without refreshing and tries to edit it. Expected: a plain message that it no longer exists, no 5xx, and it is not recreated. `manual`.

**Expected R1 state at the end of check 10:** G1 A, The Royal, 8-ball, opponent conceded; G2 B, The Royal, 8-ball, potted the black early; G3 A, Kings Cue, 8-ball, fouled on the black, three days ago; G4 B, The Royal, 8-ball, clean black; G5 B, Kings Cue, 9-ball, conceded; G6 A, Kings Cue, 8-ball, other. 8-ball: A 3, B 2. 9-ball: A 0, B 1.

### Check 11: two rivalries stay apart

**11.1** Check 11. A creates R2 and invites D; D signs up from the link and accepts (as 2.2). D logs a game in R2: winner D, types new venue "Corner Pocket", 8-ball, clean black. Expected: A's rivalry list shows R1 (with Blair QA) and R2 (with Dana QA). R2's games: just that one; R2's score: D 1, A 0. `manual`; `automated`: `separation › two rivalries keep their own games and scores`.

**11.2** Check 11 and check 4. A opens R1 again. Expected: R1's games and numbers exactly as at the end of check 10; no Corner Pocket anywhere in R1 (games, score table or venue list); R2's venue list has only Corner Pocket, not The Royal or Kings Cue. `manual`; `automated`: `separation › venue lists belong to one rivalry`.

**11.3** Check 11. B's rivalry list shows only R1; D's shows only R2. B opens R2's address and D opens R1's address. Expected: "You don't have access to this rivalry…", with none of the other rivalry's games, names, venues or score, including in the top bar and the page title (as 12.1; more exact, I15). `manual`; `automated`: `separation › a player in one rivalry can't open the other`.

### Check 12: a third player can't see a rivalry

**12.1** Check 12. C signs in and opens R1's address, then the address of R1's score page and of a single game or its edit form (whatever addresses the build has). Expected on each: "not found" or the no-access page ("You don't have access to this rivalry. A rivalry is private to its two players. If a mate invited you, open the link they sent."); the page, its **top bar**, its title and every server response (more exact, I15) in the network log contain none of: Alex QA, Blair QA, The Royal, Kings Cue, any game's date or "won by". C's own rivalry list is empty. `manual`; `automated`: `access › a non-member gets not found and no data` (API level: the data call itself refuses, not only the page).

**12.2** Check 12, writing. As C, replay the requests the app made when A logged, edited and deleted a game in R1 (copied from A's network log, with C's session instead of A's). Expected: each refused (403 or 404); R1 unchanged for A afterwards. Also as B, try the same against R2. `manual`; `automated`: `access › a non-member can't add, edit or delete`.

**12.3** If the data service is reachable from the browser (for example a hosted database the page calls directly), C uses the browser's own session to ask for R1's games and players directly. Expected: no rows. `manual` (open point O9).

### Check 13: signed-out visitors

**13.1** Check 13. In a fresh signed-out browser, open R1's address, its score page address and a game's address. Expected: each sends the visitor to the sign-in form with "Sign in to see this rivalry." and nothing of the rivalry, in the page, the top bar or the title (more exact, I15); no page or server response holds any of R1's games, names or venues (network log searched for the same words as 12.1). `manual`; `automated`: `access › signed-out visitors are sent to sign in`. `live-safe` (QA rivalry address).

**13.2** Check 13: after being sent to sign in from R1's address, C signs in. Expected: still "not found" or "no access" for R1 (being redirected must not grant access). A, sent to sign in the same way, reaches R1 (taking A back to R1 is nice, not required). `manual`.

### Check 14: a game that can't be saved

**14.1** Check 14. A, on R1 at 375 px, opens the log-game form; turn the network off (`context.setOffline(true)`); pick winner, venue and won by; save. Expected (more exact, I12): the sheet stays open with **every choice kept** and shows **"Not saved. Check your connection and try again. Your choices are still here."**; the button reads **"Try again"**; the game is **not** shown in the games list or counted in any score. Turn the network on and refresh: the game is not there (nothing was saved twice or silently later; open point O10 if the build queues games offline). B's view unchanged. `manual`; `automated`: `log game › offline save shows a not-saved message`. `live-safe`. **Changed by PST-1b:** replaced for logging by 20.8 (T4): the score goes up at once and then **back** when the save fails, with a plain message and a one-tap try again; there is no sheet holding choices. "Not shown in the games list or counted in any score" still holds once the failure is shown.

**14.2** Check 14, a server that answers with an error: with the network on, make the save request fail with a 500 (Playwright route) and, separately, never answer (time out). Expected: the same plain not-saved message, not a spinner forever, not "saved"; the message doesn't blame the wrong cause (no "you're offline" for a server error). The approved screens have only the connection wording; see open point O13. `manual`; `automated`: `log game › server error shows a not-saved message`. **Changed by PST-1b:** replaced for logging by 20.9; the rule that the message mustn't blame the connection for a server error stands (O13).

**14.3** Check 14 for edits and deletes: offline, A edits G4's winner, then deletes G6. Expected: each shows a plain not-saved or not-deleted message; after refresh online, G4 and G6 are unchanged and the score is as at the end of check 10. `manual`.

**14.4** Before 14.1, check in the page that `navigator.onLine` is true in the sandbox; if it is false before going offline, record the environment problem rather than a product failure. `manual`.

### Check 15: no ads

**15.1** Check 15. On every page reached in this run (home, sign up, sign in, rivalry list, rivalry, log game, edit game, score page in both views, invite page, not found, no access): no ad, sponsored block or ad placeholder is visible, and the network log has no request to an ad service (the domains in 0.3). `manual`; plus 0.3 `automated`. `live-safe`.

### Check 16: phone and laptop browsers

**16.1** Check 16, laptop: steps 1 to 15 run in desktop Chromium at 1920 × 1080. Expected: everything usable, no layout break; the score rows sit beside the games and there is no "See the full score" row (more exact, I16; step 19.16). `manual`.

**16.2** Check 16, Android Chrome (approximation): steps 2.2, 3.1, 3.2, 5.1, 6.1, 9.1, 10.1 and 14.1 run in Chromium with phone emulation at 375 × 812, touch on (`hasTouch`, `isMobile`). Expected: all pass, taps not clicks. `manual`. A real Android phone is `by a person` (open point O3). **Changed by PST-1b:** in 3.1 and 3.2 the log is one tap plus the details (20.1 to 20.5).

**16.3** Check 16, Safari on iPhone: the same steps as 16.2 on a real iPhone in Safari: sign in, open R1, log a game, see the score, edit, delete and undo. Expected: all work; the date control and the venue list are usable; nothing hides under the iPhone's toolbar. `by a person`; QA's sandbox has no WebKit, so QA records it as not verified unless O3 is settled. **Changed by PST-1b:** "log a game" is one tap; the logging part is done as 20.17 on both phones.

**16.4** The keyboard and screen-reader basics on every new screen (laptop): every control reachable by Tab in reading order, focus visible, Enter and Space work, the winner and "won by" choices have names a screen reader reads (the player's name, the full "won by" wording). axe: no critical or serious items. `manual`.

### Every page and call; clean-up

**17.1** Across the whole run: no 5xx in the browser network log or the test copy's server log; no page shows an error state except the deliberate not-found, no-access and not-saved ones. `manual`.

**17.2** Visible text: plain, consistent wording; the 8-ball and 9-ball "won by" values exactly as in the approved screens (the sheet's wording naming the loser, and the short list forms, both listed under "Players and data"; more exact, I5); names and venues correctly encoded. `manual`.

**17.3** Clean-up: delete R1, R2 and R3's games through the app if the build allows; leave the QA accounts. On live, delete every game and venue QA logged in the run and check the QA rivalry's numbers are back to the baseline recorded at the start. `manual`. `live-safe`.

### The source

**18.1** The source (rewritten in revision 3). The approved sources are now: the tokens file `poolscore-tokens.css` and the `design-rules` document on KAS-1550 (revision 1, attachment b4db03a7; library S9), and the approved screens on KAS-1551 (`design-spec` revision 84279e31, 72 pictures; S10). In the code: the build **loads** `poolscore-tokens.css` (byte-identical to attachment b4db03a7, or to a later revision the library names) rather than restating its values; see 19.18. `automated` (QA's own check on the checkout).

**18.2** Side by side with the approved pictures. For every screen and state in the spec's table (sign up, its errors and "taken", sign in, its error and "required"; Your rivalries, empty, start, start error, account; Invite, copied; Join, used; Rivalry, empty, 9-ball empty, loading, didn't load, no access, all games, the rival's view, long scores and names; Log a game, ready, new venue, its error, not saved, 9-ball; Score in both types; Edit; Undo after delete and after save), QA brings the build to the same state with the test data and takes a screenshot at **375 × 812 and 1920 × 1080**, then puts it beside `poolscore-<screen>-<state>-<375|1920>.png`. Expected: the same blocks in the same order, the same words (with our test names in place of "Sam" and the sample numbers), the same one chalk-filled main action, the same top-bar back link. A block missing, added or moved is a finding; a different number or name from the test data is not. "Loading" and "didn't load" are reached by slowing or failing the rivalry's data request (Playwright route). The ten differences from the design rules listed in the spec are the approved design, not findings. `manual`. Screenshots named `<CODE>-step-18.2-<screen>-<state>-<desktop|phone>-<pass|fail>.png`. **Changed by PST-1b:** the "Log a game" sheet pictures no longer describe how a game is logged. The logging states are compared with the PST-1b screens once approved (open point O16); until then they are not a source for the rivalry page after a tap.

**18.3** Approved wording. Every string in the spec's "Copy" section that the run reaches appears word for word (with the test names): the state lines, the "hasn't joined yet" line, "Who won?", "Where?", "How was it won?", the two foot prompts, the sentence, both "won by" lists in both forms, every error message, the no-access text and the three bar texts. Bad input reaches the errors: sign-up email `alex@` and a 7-character password ("Too short. Use at least 8 characters."); A's email again ("There's already an account with this email. Sign in instead, or use another email."); a wrong password ("That email and password don't match. Check both and try again."); an empty new venue ("Type the venue's name, or pick one from the list."). `manual`; `automated`: `copy › error messages match the approved wording`.

### Interface checks (approved screens, I1 to I19)

Run at the point each step names, so the R1 numbers stay as in the game table. Phone is 375 × 812 unless a step says otherwise. Measurements use the page's own element boxes and computed styles (Playwright `boundingBox()` and `getComputedStyle`) on what is on screen.

**19.1** I1. Run as step 3.2 (G2, same pub) and in step 4.2 (G5, another listed pub). A, at 375 × 812, starts on R1's page and counts taps until the "Game saved" bar shows. Expected: G2 at the same pub as the last game in **3 taps** (winner, "won by", Save game); G5 at a different listed pub in **4** (winner, pub, "won by", Save game). In both, today's date and the game type showing on the page's switch were already chosen. Also, with the page's switch on **9-ball**, A taps "I won": the sheet opens on 9-ball with the 9-ball choices; A presses Cancel, then reopens and presses **Escape**: each closes the sheet, nothing saved, focus back on the button that opened it. `manual`; `automated`: `log game › same pub in 3 taps, another listed pub in 4`. **Changed by PST-1b:** **replaced** by 20.1 to 20.3: one tap logs the game. The 3-tap and 4-tap counts are withdrawn; the 9-ball sheet, Cancel and Escape checks apply only if the build still has a sheet.

**19.2** I2. Run in steps 3.2, 4.1 and 4.2. Each time the sheet opens, the winner tapped on the page ("I won" or "<rival> won") is the one chosen in "Who won?" (the only filled block at the top) and the last game's venue is chosen in "Where?": The Royal for G2 (after G1), Kings Cue for G4 (after G3), The Royal for G5 (after G4). "The last game" is read as the last one logged in this rivalry by either player: G4 was logged by B on B's phone, and A's next sheet (G5) still opens with its venue. If the build reads it as the last one this player logged, that is a finding against I2. In a rivalry with no games (R3 before its first game) no venue is chosen. `manual`; `automated`: `log game › sheet opens with the tapped winner and the last venue`. **Changed by PST-1b:** the tapped winner is the game's winner at once (20.1, 20.3). The last venue being **chosen** is withdrawn: a game whose details are left records no pub (T2, T3; O15). The venue list may still offer the last venue first.

**19.3** I3. A starts **R3** (rival typed as "Sam", never invited) and logs three games, one each at the new venues The Royal, Coopers Arms and The Bowlo (8-ball, any "won by"). At 375 × 812 A taps "I won". Expected, without scrolling inside the sheet (its scroll position is 0): all five "won by" choices and **Save game** are fully inside the viewport (each box's top ≥ 0 and bottom ≤ 812) and not covered by another element (the topmost element at each box's centre is that control). Repeat with 9-ball. Screenshot `<CODE>-step-19.3-phone-<pass|fail>.png`. Not checked on a 667 px phone (the spec says the sheet scrolls there). `manual`. **Changed by PST-1b:** applies only if the details have a scrolling area of their own; otherwise not tested. The score staying on screen with the details showing is 20.2.

**19.4** I4. In the sheet for G2 (step 3.2) before choosing a "won by": the foot reads **"Pick how it was won."** and its height doesn't change when the sentence replaces it (no jump: Save game's box keeps its position). After the choice the foot reads the sentence, on A's phone **"Blair won at The Royal. You potted the black early."** (the spec's pattern: "<winner> won at <venue>. <won by>."). In G1 (step 3.1, A won, clean black): "You won at The Royal. Clean black." `manual`; `automated`: `log game › the foot says what is missing, then the sentence`. **Changed by PST-1b:** the foot "Pick how it was won." as a prompt before saving is withdrawn (nothing is required, 20.7). Any sentence describing the game follows the PST-1b screens (O16).

**19.5** I5. Run in steps 7.1 to 7.3. With 9-ball chosen, the five choices are exactly (A's phone, A as winner): **Sank the 9-ball; 9-ball on the break; Blair QA fouled three times in a row; Blair QA conceded; Other**. With 8-ball: **Clean black; Blair QA potted the black early; Blair QA fouled on the black; Blair QA conceded; Other**. Changing the type in the sheet clears whatever "won by" was chosen (including "conceded"). **In the edit sheet too** (settles O12): B opens G4's edit sheet (8-ball, clean black), changes the type to 9-ball. Expected: "won by" cleared, the foot reads "Pick how it was won.", Save changes saves nothing until a 9-ball choice is made; B presses Cancel, G4 unchanged. `manual`; `automated`: `log game › changing the type clears won-by`.

**19.6** I6. Run in steps 2.1 to 2.3 and 11.1. Starting a rivalry asks for "Your rival's name" with the hint "Shown as “You v Sam” until they join with their own name." (with the name typed). Then R1 reads "You v Blair" and **"Blair hasn't joined yet. You can log games now; Blair sees them after joining."**; A's rivalry list row says **"Blair hasn't joined yet"**. After B joins: A sees "You v Blair QA" on R1 and in the list, and no "hasn't joined" line. R3 keeps "Sam hasn't joined yet" through the whole run. `manual`; `automated`: `rivalry › typed rival name until they join, then their account name`.

**19.7** I7. With R1 open on A's and B's phones side by side (after 2.2): on A's phone "You" with the **red** mark on the left and "Blair QA" with the **yellow** mark on the right; on B's phone "You" with the **yellow** mark on the left and "Alex QA" with the **red** mark on the right. The same in the winner buttons ("I won" with your own mark) and the games list. In R2 (after 11.1): A red, Dana QA yellow, on both A's and D's phones, each "You" on the left. Mark colours read from the computed background of the mark elements, compared with the red and yellow tokens. `manual`; `automated`: `rivalry › starter red, joiner yellow, viewer on the left`.

**19.8** I8. On every screen QA reaches at 375 and 1920 (including the error states: sign-up error, start error, new-venue error, not saved), a script lists every element whose computed `color`, `background-color`, any `border-*-color`, `outline-color`, SVG `fill` or `stroke`, or `text-decoration-color` equals the red or the yellow token. Expected: only the round marks (round: `border-radius` 50% or an SVG circle) and none of them carry text; no error text, edge or fill is red or yellow. Also by eye on the screenshots. `manual` (scripted on the page).

**19.9** I9. On R1's page and score page, at these points, the leader's number's computed colour is the chalk token and the other's the muted token; level means both chalk; and the state line says it: after G1 (step 3.1) A 1, B 0 on A's phone: A chalk, Blair muted, "You lead by 1 after 1 game" (or "games"; a plural slip is a Minor wording finding); after G2 (2.1a): both chalk, "Level after 2 games"; after G3 (4.1) on B's phone: Alex QA chalk, B muted, "Alex QA leads by 1 after 3 games"; after 9.1 (8-ball 3–3): both chalk, "Level after 6 games". The leader's number is also heavier (font-weight). `manual`; `automated`: `score › leader colour and state line`.

**19.10** I10. After 9.3, A opens the score with **9-ball** chosen. Expected: overall Alex QA 0, Blair QA 2; Kings Cue 0 and 2; The Royal either not listed or 0 and 0 (no 8-ball number anywhere); "How games were won" lists all five 9-ball ways for each player, zeros shown as 0: Blair QA: Sank the 9-ball 1, 9-ball on the break 0, Three fouls in a row 0, Conceded 1, Other 0; Alex QA all five 0. None of the 8-ball-only ways appears. Before G7 (end of check 6), the 9-ball view shows "No 9-ball games yet." `manual`; `automated`: `score › the 9-ball view uses only 9-ball games and lists all five ways`.

**19.11** I11. R1 straight after 2.1, and R3 straight after it is started: **0 and 0**, "No games yet. Tap who won the first one.", the two winner buttons, and **no lists** (no "Latest games", no venue or "won by" rows, no "See the full score" list content). On the score page of an empty rivalry (phone): no venue or "won by" lists. `manual`.

**19.12** I12. This is step 14.1, at 375 × 812 with every choice made (winner, venue, "won by"); additionally, after "Try again" with the network back on, the game saves **once** (the games list has one new row, the score moves by one), then QA deletes it (a scratch game; the bar is left to go) and checks the score is back as at the end of check 10. `manual`; `automated`: `log game › offline save keeps the sheet and choices`. **Changed by PST-1b:** replaced by 20.8 and 20.10: try again with the network back counts the game once; there is no sheet keeping choices.

**19.13** I13. After a save (step 3.2), a delete (10.1, 10.3) and an edit (9.1): a bar reads **"Game saved"**, **"Game deleted"** or **"Changes saved"** with **Undo**. Time it from the bar appearing to it going: **8 seconds** (accept 7.5 to 9 s for the script's polling). While it shows, its box doesn't overlap the "I won" and "<rival> won" buttons' boxes, at 375 × 812, 375 × 667 and 1920 × 1080; both buttons can still be tapped. Undo inside the 8 seconds restores the game (10.1); after it goes, Undo is not offered. `manual`; `automated`: `undo › bar text and 8-second window`. **Changed by PST-1b:** still applies to a one-tap game ("Game saved" with Undo after the tap, 20.13); the bar must not cover the score either (20.2).

**19.14** I14. On R1's games list after check 6: on A's phone, A's wins (G1, G3, G4, G6) sit against the **left** edge (mark on the left) and B's (G2, G5) against the right; on B's phone the other way round. Measured: a row's mark box is in the left or right third of the list. Edited games read "edited by you" or "edited by <the other player>" as in 9.1 to 9.5 (not "edited by Alex QA" on A's own phone). `manual`; `automated`: `games list › row on the winner's side, edited by you or the rival`.

**19.15** I15. The **no-access** page (C opens R1, step 12.1), the **used-invite** page (C opens R1's link, step 2.5) and the **signed-out** page (13.1): the visible text, the top bar, `document.title` and the HTML source contain none of: Alex QA, Blair QA, Blair, The Royal, Kings Cue, "You v", any score line ("lead", "Level after"), any "won by" value or a game date. Network responses searched for the same words (as 12.1). `manual`; `automated`: `access › no rivalry data on no-access, used-invite and signed-out pages`. `live-safe` (signed-out and no-access pages of the QA rivalry).

**19.16** I16. R1 at widths **1920, 1000 and 999** (height 1080), and 375: at 1920 and 1000 the score rows (by venue, how games were won) sit **beside** the games list (their boxes side by side, not overlapping, tops within one row of each other) and there is no "See the full score" row; at 999 and 375, one column: the score rows are not on the page and "See the full score" opens them on their own page. `manual`.

**19.17** I17. At **320 × 640** (and again at 375 × 812 and 1920 × 1080), on every screen reached (each screen in 18.2): every link, button, chip, switch option and field has a box at least **44 × 44** px; every element with visible text has a computed `font-size` of at least **15 px**; `document.documentElement.scrollWidth` is no more than the viewport width (no sideways scroll), and no text is cut off (no element's `scrollWidth` larger than its box where `overflow` is hidden, except the approved "…" on a long rival name, 5-rivalry-long). `manual` (scripted); `automated`: `layout › 44 px targets, 15 px text, no sideways scroll at 320`.

**19.18** I18. In the code (QA reads the branch; not something a user sees, see the list in the report): `poolscore-tokens.css` is loaded unchanged (hash equal to attachment b4db03a7); every other stylesheet, component style and inline style has no literal colour (hex, `rgb(`, `hsl(`, named colours) and no literal size, space, radius or time except the breakpoint `62.5rem` and the three values the spec makes from tokens (`--space-8`, the 72 px top bar as row plus `--space-3`, twice `--border-control`), each written as a `calc()` of tokens. Backed on screen by a script that collects computed colours, font sizes, paddings, gaps and radii on every screen in 18.2 and checks each against the set of token values (and their `calc()` results). `automated` (QA's own check); `manual` (scripted).

**19.19** I19. On every screen in 18.2 and every page in 15.1: no advert, sponsored block, or empty box or space where one would go (side by side with the approved pictures, 18.2, which have none); no request to an ad service (0.3). `manual`; `automated` 0.3. `live-safe`.

## PST-1b: one-tap game logging (T1 to T7)

Added in revision 4 (KAS-1723). The seven PST-1b checks are numbered **T1 to T7** here, so they don't clash with the pitch's checks 1 to 16 or the interface checks I1 to I19. They replace outcome 1's check 3 and the parts of checks 4 and 8 that made pub, game type and "won by" required. Where an older step above disagrees with a T step, the T step wins; the older steps say so with **"Changed by PST-1b"**.

**The checks (word for word):**
- **T1.** On a rivalry page, one tap on "I won" or "<rival> won" logs the game. The score on screen goes up straight away, before the save finishes. The page does not change, navigate or open a sheet that hides the score.
- **T2.** After that tap, the optional details (pub, 8-ball or 9-ball, how it was won) appear on the same page. The player can fill any, all or none; leaving them logs nothing extra and the game stays counted.
- **T3.** Game type defaults to the last one used in that rivalry (8-ball for the first game) and can be changed in the details. Pub and "won by" may stay empty.
- **T4.** The save happens in the background. If it fails, the score goes back, the player is told plainly, and can try again. A game is never counted twice (the existing save key).
- **T5.** A game with no pub or no "won by" counts in the overall score, and the by-pub and by-how-won views still add up (such games show as "not recorded" or are left out, with the total still right).
- **T6.** Edit, delete and Undo still work for a game logged this way.
- **T7.** Meets the repository's own rules and required checks; no new lint, type or test failures against `main`.

**How QA reads two words** (say if you want them read differently, open point O15):
- **"Straight away":** the new score is on screen within **300 ms** of the tap, measured while the save request is held unanswered (so it is shown before the save finishes, not merely fast).
- **"The page does not change":** after the tap the address is the same, no page load happens, no dialog, sheet or overlay opens, and the score stays where it was (its box doesn't move by more than 1 px), fully on screen and not covered by anything (the topmost element at the centre of each score number is that number). The details appearing below or beside it is expected (T2).

### Players and data for PST-1b

A fresh rivalry, **R4**, so the older tallies stay as they are. A starts R4 with the rival typed as **Eden**; a new test-copy player **E (Eden QA, `eden.pool-qa@example.test`)** signs up from A's invite link and joins before the first game (as 2.2). A is red and "You" on the left on A's phone; E is yellow (I7). Venues in R4: **The Royal** (typed in H2) and **Kings Cue** (typed in 20.12). On the live site, the live-safe steps use the live QA rivalry A–B instead and delete every game they log.

| Game | Logged by | One tap | Details filled afterwards | Type recorded | Pub | Won by |
|---|---|---|---|---|---|---|
| H1 | A | "I won" | none | 8-ball (first game's default) | not recorded | not recorded |
| H2 | A | "Eden QA won" | pub only: types **The Royal** | 8-ball (default) | The Royal | not recorded |
| H3 | A | "I won" | all three: picks The Royal, leaves 8-ball, Clean black | 8-ball | The Royal | clean black |
| H4 | E | "I won" | type 9-ball, "Sank the 9-ball"; no pub | 9-ball | not recorded | sank the 9-ball |
| H5 | A | "I won" | none | **9-ball** (default: H4 was the last game) | not recorded | not recorded |
| H6 | A | "Eden QA won" | type 8-ball, "You conceded" (E won by A conceding); no pub | 8-ball | not recorded | opponent conceded |

**Expected after H1 to H6:**
- **8-ball:** overall A 2, E 2. By pub: The Royal A 1, E 1; not recorded A 1, E 1 (or no such row, with the overall still 2 and 2). How won, A: clean black 1, not recorded 1, the other four 0; E: opponent conceded 1, not recorded 1, the other four 0.
- **9-ball:** overall A 1, E 1. By pub: not recorded A 1, E 1 (or no pub rows, with the overall still 1 and 1). How won, E: sank the 9-ball 1; A: not recorded 1; every other way 0.
- **Never:** an empty pub or "won by" counted under a real pub, under "Other", or under any named way; a "not recorded" game missing from the overall score.

### Steps

**20.1** T1, the tap. A and E each have R4 open on their own phone (375 × 812). A taps **"I won"** (H1), with A's save request held unanswered for 5 seconds (Playwright route). Expected: within 300 ms of the tap, A's score reads **You 1, Eden QA 0** while the save is still unanswered; the state line moves with it; the game is in A's "Latest games" list. When the save is let through, the score stays at 1 and 0 (it does not count again or flicker back). On A's next refresh and on E's refresh: 1 and 0, one game. Repeat at 1920 × 1080 for H2 ("Eden QA won", 1 and 1). `real-use`; `automated`: `one tap › the score goes up before the save finishes`. `live-safe` (on the QA rivalry; the game is deleted in 20.11).

**20.2** T1, the page doesn't move. During 20.1, record before and after the tap: the address, any page load (`framenavigated`), any element with `role="dialog"`, `aria-modal="true"` or an open `<dialog>`, the score numbers' boxes and the topmost element at their centres, and the scroll position. Expected: the same address, no page load, no dialog, sheet or overlay; the score in the same place (≤ 1 px), fully in the viewport and not covered. Both at 375 × 812 and 1920 × 1080, with the details showing (T2). Screenshot before and after the tap. `real-use`; `automated`: `one tap › logging keeps the page and the score in view`. `live-safe` (same game as 20.1).

**20.3** T1, the other button. E, on E's phone, taps **"I won"** (H4, before filling anything) and, separately on a scratch tap that E undoes, **"Alex QA won"**. Expected: one tap each; E's own score moves at once for "I won", Alex QA's for "Alex QA won"; nothing else on E's page changes (as 20.2). The undone scratch game leaves no trace on either phone after refresh. `real-use`; `automated`: `one tap › either winner button logs the right winner`.

**20.4** T2, fill none. Straight after H1's tap, the details show on the same page: pub, 8-ball or 9-ball, how it was won. A fills nothing and leaves them in each of these ways, one at a time on scratch games that are deleted afterwards: (a) does nothing for 30 seconds; (b) refreshes the page; (c) goes back to the rivalry list and returns; (d) taps the next "I won". Expected each time: the game counts once, as 8-ball, with **no pub and no "won by"** (shown as "not recorded" or simply without them; never a pub or a way A didn't tap, including the last game's pub). Nothing else is logged: the games list has exactly one more game per tap, and E's refreshed phone agrees. In (d), the details now shown belong to the new game, and the earlier game keeps what it had. `real-use`; `automated`: `details › leaving them logs nothing extra`. `live-safe` ((a) and (b) only, on games deleted in 20.11).

**20.5** T2, fill some and fill all. H2: A taps "Eden QA won", then in the details types the new pub **The Royal** and nothing else. H3: A taps "I won", picks The Royal, leaves 8-ball, taps **Clean black**. Expected: H2 shows The Royal and no "won by"; H3 shows The Royal, 8-ball, Clean black; the score moved once per game (on the tap) and not again when details were filled. On E's refreshed phone both games show the same details. Repeat one fill with the save held unanswered (as 20.1) and the details filled before the save answers: when it answers, the game has those details, counted once. `real-use`; `automated`: `details › any, all or none can be filled`.

**20.6** T3, the default type. Expected: H1 (the first game in R4) shows **8-ball** chosen in its details. H4: E changes the type to **9-ball** in the details and taps "Sank the 9-ball"; the score moves from the 8-ball count to the 9-ball count on E's phone, and the "won by" choices are the 9-ball five (I5). H5: A taps "I won" on A's phone: the details show **9-ball** already chosen (the last game in R4, logged by E on another phone), and H5 counts as 9-ball with nothing filled. H6: A taps "Eden QA won", changes to **8-ball** and taps "You conceded"; the next tap's details (a scratch game, deleted afterwards) show 8-ball. In R1 and R2, the default follows their own last games, not R4's: open R2 straight after H5 and tap (a scratch game, deleted): **8-ball** (R2's only game is 8-ball). If the default followed the last game **this player** logged rather than the rivalry's last game, H5 would show 8-ball: a finding against T3. `real-use`; `automated`: `details › type defaults to the rivalry's last game, 8-ball first`.

**20.7** T3, empty is allowed. For H1, H2, H4 and H5 nothing asks for a pub or a "won by": no prompt that says one is needed, no red or error state, no "Save" that must be pressed before the game counts. `real-use`; `automated`: covered by `details › leaving them logs nothing extra`.

**20.8** T4, a failed save, offline. A, at 375 × 812, sets the network off (`context.setOffline(true)`, after checking `navigator.onLine` is true first, as 14.4) and taps "I won". Expected: the score goes up at once (T1), then, when the save fails, **goes back** to what it was; the scratch game leaves the "Latest games" list; a plain message tells A the game wasn't saved and offers a way to **try again** with one tap. Details tapped during the failed save are not saved anywhere. With the network back on, A taps try again: the score goes up once and stays; after refresh, on both phones, exactly one new game. Then A deletes it (no Undo) and checks the score is back. `real-use`; `automated`: `one tap › a failed save puts the score back and offers try again`. `live-safe` (nothing is saved while offline; the retried game is deleted in the same step).

**20.9** T4, a server error and no answer. With the network on, make the save fail with a **500** (Playwright route), then separately with **no answer** (a time-out). Expected each time: the score goes back, a plain not-saved message, try again; no spinner forever, never "saved", and a server error isn't blamed on the connection (open point O13). Retry with the route removed: counted once. `real-use`; `automated`: `one tap › server error and time-out put the score back`.

**20.10** T4, never counted twice. (a) Let A's save reach the server but drop its answer (Playwright route: pass the request on, then fail the response), so A sees it as failed; A taps try again. Expected: after refresh on both phones, **one** game, and the score up by one. (b) A taps try again twice quickly on a failed save: one game. (c) A's tap with a slow network (save held 5 s), then A refreshes before it answers: after the answer, one game or none, never two, and the score on screen after refresh matches the games list. (d) A quick second tap on "I won" within half a second: record whether it logs one game or two (open point O14); it must not be counted three times or differ between the phones. Delete every scratch game afterwards. `real-use`; `automated`: `one tap › a retried save is counted once`.

**20.11** T5, the views add up. After H1 to H6 (scratch games deleted), A opens R4's score in both types, on phone and laptop, and E does the same. Expected: every number as in "Expected after H1 to H6". The by-pub numbers plus any "not recorded" add up to the overall for each player; the by-how-won numbers plus any "not recorded" add up to the overall; if the build leaves such games out of the breakdowns instead, the overall is still the full count and no breakdown row is larger than it should be. "Not recorded" (if shown) is never listed as a pub to pick or a way to win in the details. On live: delete every game QA logged and check the QA rivalry's numbers are back to the baseline. `real-use`; `automated`: `score › games without pub or won-by still add up`. `live-safe` (view, then clean-up).

**20.12** T6, edit. A edits **H1** (logged with no details): types the new pub **Kings Cue**, sets "won by" **Other**, and changes the winner to Eden QA. Expected, 8-ball: overall A 1, E 3; by pub The Royal A 1, E 1, Kings Cue A 0, E 1, not recorded A 0, E 1; how won, A: clean black 1, not recorded 0; E: opponent conceded 1, other 1, not recorded 1. H1 shows "edited by you" on A's phone and "edited by Alex QA" on E's (I14). Then E edits **H2**, changing only the type to 9-ball: H2 moves to the 9-ball view (8-ball overall A 1, E 2), its pub stays The Royal and its empty "won by" stays empty. Undo the edit with the bar's Undo (I13): H2 back as it was. `real-use`; `automated`: `edit › a one-tap game can be edited, details added later`.

**20.13** T6, delete and Undo. A deletes **H5** (no details) and presses **Undo** straight away: H5 is back, 9-ball, counted once, nothing filled in; numbers as before. A deletes **H5** again and lets the bar go (8 seconds): gone from both phones after refresh and from every score, including "not recorded". Also: A taps "I won" and presses the save bar's **Undo** (19.13) before and after the save answers (the second with the save held 5 s): the game is gone and the score back in both, after refresh on both phones. `real-use`; `automated`: `delete › a one-tap game can be deleted and undone`. `live-safe` (on the games QA logged in 20.1 and 20.4).

**20.14** T1 to T6, separation and access. As C, replay the requests A's phone made when logging H1 and filling H3's details (copied from A's network log, with C's session). Expected: each refused (403 or 404), nothing changes in R4 for A or E. The same as E against R1. `real-use`; `automated`: covered by `access › a non-member can't add, edit or delete`, extended to the details request.

**20.15** T1 to T6, the screens. On R4 with the details showing, and after a failed save: axe (as in Markers) with no critical or serious items; Tab from "I won" through the details and back: every detail reachable, focus visible, Enter and Space work; the new score is announced to a screen reader or readable as text where it changed (record what the build does). Every tap target in the details at least 44 × 44, text at least 15 px, no sideways scroll at 320 px (I17). Red and yellow only as round marks (I8). Where the PST-1b screens have been approved (open point O16), compare side by side as in 18.2 and word for word as in 18.3. `real-use`.

**20.16** T7. Step 0.2 on `origin/main` and the branch: install from the lockfile without install scripts, type-check, lint and every test suite (`--maxWorkers=2`); counts compared, nothing new failing; every `automated` test named in 20.1 to 20.13 present, running and asserting what the step says; every workflow in `.github/workflows/` would pass; the repository's own rules (`CLAUDE.md`, `AGENTS.md`, `README.md`) followed, including `docs/test-scripts/<CODE>.md` matching this document. `automated`.

**20.17** T1, T2 and T4 on real phones. A person, on a **real iPhone (Safari)** and a **real Android phone (Chrome)**, signed in to a QA rivalry (live, or the test copy if it is reachable from a phone): taps "I won" once. Expected: the score changes at once, under the finger, the page doesn't move or open anything over the score, and the details appear; leaving them, the game stays counted after a refresh. Then, in flight mode, taps "<rival> won": the score goes up, then back, with a plain message; flight mode off, try again: counted once. Delete the test games. Record pass or fail for each phone. Replaces 3.3's stopwatch. `by a person` (QA's sandbox has neither phone: open point O3).

### Coverage, PST-1b

| Check | Steps |
|---|---|
| T1 one tap logs it, score up before the save, page doesn't move | 20.1, 20.2, 20.3, 20.17 |
| T2 details on the same page; any, all or none; leaving logs nothing extra | 20.4, 20.5, 20.17 |
| T3 type defaults to the rivalry's last (8-ball first); pub and "won by" may be empty | 20.6, 20.7 |
| T4 background save; on failure the score goes back, told, try again; never twice | 20.1, 20.8, 20.9, 20.10, 20.17 |
| T5 games without pub or "won by" count and the views add up | 20.11 |
| T6 edit, delete and Undo for a one-tap game | 20.12, 20.13 |
| T7 repository rules and checks; nothing new failing | 20.16, 0.2 |

Also: separation 20.14; accessibility and the approved screens 20.15.

Live-safe, PST-1b: 20.1, 20.2, 20.4 (a, b), 20.8, 20.11, 20.13.

Every T check can be tested as something a user does and sees except **T7**, which is about the repository; it is checked on the checkout (20.16), as check 7 says.

## PST-1c: type the score, reset and delete a rivalry (P1 to P23)

Added in revision 5 (KAS-1771), from the `pitch` document on KAS-1769 (revision 1, 22 Dec 2026), Kasper's conditions to accept (22 Dec 2026 05:11 UTC): "Need to be able to revise scores (manually type the score), reset the rivalry, delete the rivalry". The 23 checks are numbered **P1 to P23** here, so they don't clash with checks 1 to 16, I1 to I19 or T1 to T7. Nothing in outcome 1 or PST-1b changes; the older steps still apply to games logged in R1 to R4.

**Outcome (word for word):** Either player of a rivalry can type its score, reset it to 0–0, or delete it for both, each after a confirmation step and with the app's usual few-seconds Undo. Nothing else changes.

**The checks (word for word):**

*Typing the score*
- **P1.** On a rivalry page, either player taps the score (or an "Edit score" control next to it), types the two numbers for the game type on screen (for example "You 12", "Tay 9") and saves. The score on screen shows 12–9 straight away, and the page stays where it is.
- **P2.** Only whole numbers from 0 to 999 are accepted. A blank, a letter, a negative number or a decimal shows a plain message next to the box and the score does not change.
- **P3.** Typing the 8-ball score leaves the 9-ball score as it was, and the other way round. "Your rivalries" shows the new score in that rivalry's score line.
- **P4.** After a typed score of 12–9, tapping "I won" makes it 13–9. Deleting a game that was logged before the typed score takes one off that player's side (for example 12–9 becomes 11–9); Undo of that delete brings it back to 12–9.
- **P5.** In the by-pub view and the how-won view, the difference between the typed score and the logged games shows as one "Typed in" line for each player, separate from "Not recorded", and every view adds up to the score at the top. With a typed score lower than the logged games, the "Typed in" line shows a minus and the totals still add up.
- **P6.** Saving a typed score shows Undo for a few seconds; Undo puts the score and the breakdowns back exactly as they were.
- **P7.** The other player sees the typed score within 5 seconds, with "Score set to 12–9 by <name>" and the date on the rivalry page.

*Reset*
- **P8.** Either player chooses "Reset rivalry" on the rivalry page. A confirmation names the rival and says the 8-ball and 9-ball scores go back to 0–0 and all games are removed for both players. "Cancel" changes nothing.
- **P9.** After confirming, both scores show 0–0, the games list is empty, the by-pub and how-won views are empty, and any "Typed in" line is gone. Both players are still in the rivalry and the pub list still offers the rivalry's pubs.
- **P10.** Undo after a reset brings back every game, its details and any typed score, exactly as before. Once Undo is gone, the reset stays.
- **P11.** The other player sees 0–0 within 5 seconds, with "Reset to 0–0 by <name>" and the date. "Your rivalries" shows 0–0 for both.
- **P12.** After a reset, one tap on "I won" logs a game and shows 1–0.

*Delete*
- **P13.** Either player chooses "Delete rivalry". A confirmation names the rival and the current score and says it will be gone for both players and can't be brought back once Undo has gone. "Cancel" changes nothing.
- **P14.** After confirming, the player lands on "Your rivalries", the rivalry is no longer listed, and Undo shows for a few seconds. Undo brings the rivalry back with every game, typed score and both players, exactly as before.
- **P15.** The other player no longer sees it in "Your rivalries". If they have it open, within 5 seconds or on their next tap they see "<name> deleted this rivalry" and a link to "Your rivalries"; nothing they tap logs a game into it.
- **P16.** Once deleted, the rivalry's old address shows the same "not found" page as a rivalry that never existed, for both players and for anyone else, and an unused invite link for it shows the existing "this link doesn't work" message and adds nobody.
- **P17.** Before the rival has joined, the player who started it can type the score, reset and delete it.

*Privacy, failures and the repository*
- **P18.** Only the two players of a rivalry can type its score, reset it or delete it. A signed-out visitor or a signed-in player who isn't in it gets the same "not found" answer as for a rivalry that doesn't exist, over the page and over a direct request, and nothing changes. Undo of a reset or delete works only for the player who did it.
- **P19.** A player's other rivalries are untouched by typing a score, a reset or a delete in one rivalry.
- **P20.** If a save fails (offline, server error, no answer), the player is told plainly, nothing has changed for either player, and they can try again. A repeated attempt never applies a change twice.
- **P21.** The new controls and confirmations follow the approved design rules and tokens file (KAS-1550) and the design spec for this change, read from the tokens with no raw colours or sizes, and work at phone and laptop size with a keyboard and a screen reader.
- **P22.** Any database change only adds (as the repository's migration rule requires); existing games, pubs and scores are unchanged by deploying it.
- **P23.** Meets the repository's own rules and required checks: no new lint, type or test failures against `main`, QA's test script for PST-1c copied into `docs/test-scripts/PST-1.md`, and its automated steps tested with their step numbers in the test names.

**How QA reads four words** (say if you want them read differently, open point O18):
- **"Straight away"** (P1): the typed score is on screen within **300 ms** of Save, measured while the save request is held unanswered, as T1 (20.1).
- **"The page stays where it is"** (P1): the same address, no page load, and once the score box has closed, the score is in the same place (≤ 1 px) and the scroll position unchanged, as 20.2.
- **"A few seconds" of Undo** (P6, P10, P14): the app's existing bar, about **8 seconds** (I13). Undo is gone when the bar has gone, after a refresh and after leaving the page.
- **"Within 5 seconds"** (P7, P11, P15): as check 5 (5.1), the other player's page shows the change within 5 seconds of the save, on a refresh **or** without one. QA records which. P15's "or on their next tap" is tested both ways.

### Players and data for PST-1c

Three fresh rivalries, so R1 to R4 keep their numbers (they are the "other rivalries" of P19). All names made up. Player **E (Eden QA)** is the test-copy player from PST-1b. On the live site, only the scratch rivalry RL is used (below).

| Rivalry | Players | Used for |
|---|---|---|
| **R5** | A starts it typing "Eden"; **E** joins by the invite link before any game. A red, E yellow. | typing the score, reset, delete, the other player's view (P1 to P16, P18 to P20) |
| **R6** | A starts it typing **"Sam"**; nobody joins; its invite link is never opened. | before the rival has joined, and the unused invite link (P16, P17) |
| **R7** | A starts it typing "Dana"; **D** joins. | failure steps that must not touch R5 (P20) |
| **RL** (live only) | live QA A starts it typing "Blair"; live QA B joins by the link. Made up by QA in the run; deleted at its end. | the live-safe steps. The existing live QA rivalry A–B is only looked at (P19), never typed, reset or deleted. |

**R5's games, logged by one tap and details filled (PST-1b), before any typed score:**

| Game | Logged by | Winner | Pub | Type | Won by |
|---|---|---|---|---|---|
| K1 | A | A | The Royal (typed new) | 8-ball | clean black |
| K2 | E | E | The Royal | 8-ball | opponent conceded |
| K3 | A | A | none | 8-ball | none |
| K4 | E | E | Kings Cue (typed new) | 9-ball | sank the 9-ball |

**R5's running numbers** (A is "You" on A's phone; on E's phone the sides swap):

| After | 8-ball A–E | 8-ball by pub (A / E) | 8-ball how won (A / E) | 9-ball A–E |
|---|---|---|---|---|
| K1 to K4 (baseline S0) | **2–1** | The Royal 1 / 1; Not recorded 1 / 0 | A: clean black 1, Not recorded 1. E: opponent conceded 1 | **0–1** (Kings Cue 0 / 1; E sank the 9-ball 1) |
| A types 8-ball **12–9** (S1) | **12–9** | The Royal 1 / 1; Not recorded 1 / 0; **Typed in 10 / 8** | A: clean black 1, Not recorded 1, **Typed in 10**. E: opponent conceded 1, **Typed in 8** | 0–1 unchanged |
| A deletes K1 (S2) | **11–9** | The Royal 0 / 1; Not recorded 1 / 0; Typed in 10 / 8 | A: Not recorded 1, Typed in 10. E: as S1 | 0–1 |
| Undo of that delete | **12–9** (= S1 exactly) | as S1 | as S1 | 0–1 |
| A taps "I won", no details (K5) (S3) | **13–9** | The Royal 1 / 1; Not recorded 2 / 0; Typed in 10 / 8 | A: clean black 1, Not recorded 2, Typed in 10. E: as S1 | 0–1 |
| E types 9-ball, on E's phone "You 6", "Alex QA 4" (S4) | 13–9 unchanged | as S3 | as S3 | **4–6** (Kings Cue 0 / 1; Typed in 4 / 5) |
| A types 8-ball **1–0** (lower than the games) (S5) | **1–0** | The Royal 1 / 1; Not recorded 2 / 0; **Typed in −2 / −1** | A: clean black 1, Not recorded 2, **Typed in −2**. E: opponent conceded 1, **Typed in −1** | 4–6 |

Each row adds up: by pub and how won, each player's lines (including "Not recorded" and "Typed in") sum to that player's number at the top. Step 21.4 puts S3 back before the reset steps (by typing 13–9), so the reset is tested on a rivalry with games, details, a pub list and a typed score in both game types.

### Steps

**21.0** Before anything: record, on A's phone, the 8-ball and 9-ball overall, by-pub and how-won numbers and the games list of **R1, R2, R3 and R4**, and "Your rivalries" for A, B, D and E (screenshots and text). These are the P19 baseline, compared in 21.25. Set up R5 with K1 to K4 (as the table), R6 with two games logged by A (G1: A won, 8-ball; G2: "Sam won", 8-ball; no details), and R7 with one game. Check S0 on both phones. `real-use`.

**21.1** P1, A types the score. On A's phone (375 × 812), R5, 8-ball on screen, at S0. A taps the score (or the "Edit score" control; record which the build has), types **"You 12"** and **"Eden QA 9"** and saves, with the save request held unanswered for 5 seconds (Playwright route). Expected: the score reads **You 12, Eden QA 9** within 300 ms of Save, while the save is still unanswered; the page stays where it is (as in "How QA reads"); when the save answers it stays 12–9, and after a refresh it is still 12–9. Repeat on E's phone at 1920 × 1080 (E types the same 9-ball score in 21.5): either player can do it. `real-use`; `automated`: `21.1 typed score › either player types the score and it shows straight away`. `live-safe` (on RL).

**21.2** P2, what is refused. In the score box, try each of these in one or both boxes and save: blank; `a`; `12a`; `-1`; `1.5`; `1,5`; `1e2`; `1000`; a space only; and, separately, the box left untouched. Expected each time: a plain message **next to the box** (record the words), the box marked for a screen reader (`aria-invalid` or the message tied to the box), nothing saved (no change on refresh, no "Score set" line, no request that changes data in the network log), and the score on screen unchanged. Then: `0` and `0`; `999` and `999`; `007` (record whether it is taken as 7 or refused; either is fine if it's plain): accepted, shown as typed. A crafted request with each refused value, sent with A's session past the form, is refused with a 4xx and changes nothing. Put S1 back afterwards (type 12–9). `real-use`; `automated`: `21.2 typed score › only whole numbers 0 to 999`.

**21.3** P3, the other game type and the list. At S1, A switches to 9-ball: still **0–1**, no "Typed in" line, no "Score set" line in 9-ball (record if the line shows for both types). A's "Your rivalries" shows R5's score line with 12–9 (if the list shows only one game type, record which, and that it agrees with the rivalry page for that type). E's list, refreshed, the same with sides swapped. Later, at S4 (21.5), 8-ball is still 13–9. `real-use`; `automated`: `21.3 typed score › 8-ball and 9-ball are typed apart`. `live-safe` (on RL).

**21.4** P4, games after a typed score. At S1, A deletes **K1** (logged before the typed score). Expected: **11–9**; then A presses the bar's **Undo**: **12–9**, K1 back with its pub and "won by" (S1 exactly). Then A taps **"I won"** (K5) and leaves the details: **13–9** (S3). E's refreshed phone agrees at each point. Also, on scratch games deleted afterwards: E taps "I won" at S3: 13–10; E deletes it: 13–9. And A edits K2's winner to A (and back): the score moves by one on each side and back. Expected numbers in each view as in the table. `real-use`; `automated`: `21.4 typed score › later games, deletes and Undo move it from there`. `live-safe` (on RL).

**21.5** P5, the breakdowns. At S3 (8-ball) and S4 (9-ball), A and E each open the by-pub and the how-won view, on phone and laptop. Expected: exactly the numbers in the table, a single **"Typed in"** line per player (one row or one value per player, not one per save), labelled "Typed in", shown **apart** from "Not recorded" and never merged with it, never offered as a pub or a way to win in the details; each player's lines sum to the score at the top. Then A types **1–0** in 8-ball (S5). Expected: Typed in **−2** for A and **−1** for E (a minus sign, not a hyphen read as a dash; record the character), the other lines unchanged, and the sums still 1 and 0. Nothing shows NaN, blank or a negative score at the top. `real-use`; `automated`: `21.5 typed score › "Typed in" makes every view add up, including a minus`.

**21.6** P6, Undo of a typed score. At S5, A types **20–20** and presses the bar's **Undo** (within the 8 seconds). Expected: the score, both breakdowns (including the −2 and −1) and the "Score set" line are back **exactly** as at S5 (compare the text of the score, both views and the line before and after), on A's phone and, refreshed, on E's. The bar reads as the app's other bars (record its words) with Undo; it does not cover the score or the winner buttons (I13). Then A types **13–9** and lets the bar go: S3's numbers, with Typed in 10 / 8 (this is the state the reset steps start from; record it). Undo is not offered after a refresh. `real-use`; `automated`: `21.6 typed score › Undo puts score and breakdowns back`. `live-safe` (on RL).

**21.7** P7, the other player. E has R5 open on E's phone, not refreshed. A types 8-ball 12–9 (in 21.1). Expected: within 5 seconds of A's save, E's page shows **Alex QA 12, You 9** (sides swapped on E's phone) and **"Score set to 12–9 by Alex QA"** with today's date (record the exact text, where it sits, and whether a refresh was needed; P7's "12–9" is the score as written in the line: record whether the line is in A's order or E's on E's phone). On A's own phone, record what the line says (for example "by you"). After E types 9-ball in 21.5, A sees "Score set to 4–6 by Eden QA" (or as the build orders it) in 9-ball within 5 seconds. Timed from the save's answer. `real-use`; `automated`: `21.7 typed score › the rival sees it with who and when`. `live-safe` (A and B on RL).

**21.8** P8, the reset confirmation. **E** (the joiner, to show either player can), R5 at S3 with the 9-ball S4 score, chooses **"Reset rivalry"**. Expected: a confirmation that names the rival (**"Alex QA"**) and says the 8-ball **and** 9-ball scores go back to 0–0 and **all games are removed for both players** (record the words); focus moves into it and stays there; it has **Cancel**. E presses Cancel: nothing changes (score, games, breakdowns, list, A's phone; no request that changes data in the network log). Repeat with Escape and, if the confirmation has one, the close button or a tap outside: each changes nothing. `real-use`; `automated`: `21.8 reset › confirmation names the rival, Cancel changes nothing`. `live-safe` (Cancel only, on RL).

**21.9** P9, after a reset. E confirms the reset. Expected on E's phone: 8-ball **0–0** and 9-ball **0–0**; the games list empty (the app's empty state, I11); by-pub and how-won empty in both types, **no "Typed in" line**, no "Not recorded" line; no error state. Both players still in the rivalry: E's top bar "You v Alex QA", A's "You v Eden QA" (no "hasn't joined yet"), marks unchanged (A red, E yellow). The pub list in the details after a scratch tap still offers **The Royal** and **Kings Cue** (the scratch game is then deleted, back to 0–0). `real-use`; `automated`: `21.9 reset › scores, games and breakdowns empty, players and pubs kept`. `live-safe` (on RL).

**21.10** P10, Undo of a reset. Before 21.9's confirm, save the text of R5's 8-ball and 9-ball scores, both breakdowns in both types, every game in the list with its winner, date, pub, type, "won by" and any "edited by" mark, and the "Score set" lines (state S3/S4). E resets and presses **Undo** within the 8 seconds. Expected: every one of those back **exactly** (compare the saved text), on E's phone and, refreshed, on A's: games K2 to K5 and K1 with all details, Typed in 10 / 8 and 4 / 5. Then E resets again and lets the bar go; after 8 seconds, a refresh and leaving and coming back: **0–0**, nothing back. `real-use`; `automated`: `21.10 reset › Undo restores everything; after it, the reset stays`. `live-safe` (on RL).

**21.11** P11, the other player after a reset. A has R5 open, not refreshed, during 21.10's final reset. Expected: within 5 seconds, A's page shows 0–0 in both types and **"Reset to 0–0 by Eden QA"** with today's date (record the words and whether a refresh was needed). A's and E's "Your rivalries" show R5 at **0–0**. A's page shows no Undo for E's reset. `real-use`; `automated`: `21.11 reset › the rival sees 0–0 with who and when`. `live-safe` (on RL).

**21.12** P12, a game after a reset. A taps **"I won"** once (K6, no details). Expected: **You 1, Eden QA 0**, one game in the list, no "Typed in" line, breakdowns 1 under "Not recorded" (or as T5 allows); E sees 0–1 from E's side. The type is 8-ball (record the default after a reset). `real-use`; `automated`: `21.12 reset › one tap after a reset shows 1–0`. `live-safe` (on RL).

**21.13** P13, the delete confirmation. Before deleting, make R5 worth bringing back: A types 9-ball **3–2**, logs K7 ("Eden QA won", Kings Cue, 8-ball, Foul on the black). Save its full text as in 21.10 (state S6: 8-ball 1–1, 9-ball 3–2). A chooses **"Delete rivalry"**. Expected: a confirmation that names the rival (**"Eden QA"**), the **current score** (record which type or types it names; the one on screen at least), says it will be **gone for both players** and **can't be brought back once Undo has gone** (record the words); focus inside; **Cancel**, Escape and any close button each change nothing (as 21.8). Delete is set apart from Reset so one can't be pressed for the other by a slip (record their places and labels). `real-use`; `automated`: `21.13 delete › confirmation names the rival and the score, Cancel changes nothing`. `live-safe` (Cancel only, on RL).

**21.14** P14, deleting and Undo. E has R5 open on E's phone (for 21.15). A confirms. Expected: A lands on **"Your rivalries"**, R5 isn't listed, and a bar with **Undo** shows. A presses Undo within the 8 seconds. Expected: R5 is listed again; opening it shows S6 **exactly** (compare the saved text: every game with its details, both typed scores, the "Score set" and "Reset" lines, both players and their marks); E's refreshed phone shows R5 in E's list and the same page. A crafted Undo request from **E's** session for A's delete is refused (P18, 21.18). `real-use`; `automated`: `21.14 delete › lands on the list; Undo brings it all back`. `live-safe` (on RL).

**21.15** P15, the other player after a delete. E has R5 open, not refreshed. A deletes again and lets the bar go. Expected: (a) without E tapping, within 5 seconds, E sees **"Alex QA deleted this rivalry"** and a link to **"Your rivalries"** (record whether it appeared by itself or only on the next tap); (b) on a second run of this step, E taps **"I won"** before seeing the message, after A's delete but **before** A's Undo bar has gone; E is told it was deleted, the score doesn't stay up, and nothing is "saved"; then A presses Undo: R5 comes back with **no** game from E's tap (games list as S6). Then A deletes it again and lets it go. (c) E taps every other control still on screen (the other winner button, a game's edit, details, the score box, Reset): each shows the deleted message, none saves. E's "Your rivalries" no longer lists R5. `real-use`; `automated`: `21.15 delete › the rival is told and can't log into it`.

**21.16** P16, the old address and invite. With R5 deleted for good (21.15): open R5's address, and its score page and a game's address if the build has them, as **A**, **E**, **C** (signed in, never in it) and a **signed-out** visitor; then open a rivalry address with a **made-up id of the same shape** as each of the same four. Expected: for each person, the deleted rivalry's page is **the same** as the made-up one: same visible text, same title, same HTTP status (record it), no names, pubs, scores or dates of R5 in the page or any network response (words as 12.1). For **R6** after its delete (21.17): its **unused invite link**, opened signed in as **D** and signed out, shows the existing **"this link doesn't work"** message (the same as a made-up invite link; compare), D's "Your rivalries" is unchanged, and nobody is added. `real-use`; `automated`: `21.16 delete › old address is not found for everyone; unused invite doesn't work`. `live-safe` (on RL after its delete: A, B, C and signed out; RL's invite was used, so the unused-invite part is test copy only).

**21.17** P17, before the rival has joined. On **R6** ("You v Sam", never joined, G1 and G2 → 8-ball 1–1), A: types 8-ball **5–3** (shows 5–3, Typed in 4 / 2); resets (the confirmation names **"Sam"**; Undo brings back G1, G2 and 5–3; reset again: 0–0); taps "I won" (1–0); deletes (the confirmation names "Sam" and the score; Undo brings it back; delete again and let it go). Expected: every control offered and working for A with no rival joined; no message about a missing rival. Then 21.16's invite part. `real-use`; `automated`: `21.17 before join › the starter can type, reset and delete`. `live-safe` (on a live scratch rivalry A starts with "Sam QA", never joined, deleted at the end).

**21.18** P18, only the two players. (a) As **C**, open R5 (before its delete) and look for the score box, Reset and Delete: C sees the same "not found" page as a made-up id (as 21.16), with no controls. (b) Replay, with **C's** session and then with **no session**, each request A's and E's phones made to type the score, reset, delete, and Undo a reset and a delete (copied from their network logs). Expected: each answered the **same** way as the same request for a made-up rivalry id (status and body; record them), and nothing changes: A's and E's refreshed pages, scores, breakdowns and lists as before. (c) Replay **E's** Undo of E's reset with **A's** session, and A's Undo of A's delete with **E's** session: refused; nothing restored. (d) As **E** (not in R1), replay the type, reset and delete requests against **R1**: the made-up-id answer; R1 unchanged. `real-use`; `automated`: `21.18 access › only the two players can type, reset or delete; Undo only by who did it`. `live-safe` ((a) and the signed-out part of (b), on RL).

**21.19** P19, other rivalries. After each of 21.1 (type), 21.10 (reset) and 21.15 (delete), A opens **R1, R2, R3 and R4** and A's "Your rivalries"; E opens R4. Expected: every number, game and pub exactly as recorded in 21.0, in both types; R7 (A and D) unchanged; R1's venue list has no pub of R5's that it didn't have. On live: the existing live QA rivalry A–B is unchanged by everything done on RL (compare with its numbers at the start of the run). `real-use`; `automated`: `21.19 separation › one rivalry's type, reset and delete leave the others`. `live-safe` (the QA rivalry, look only).

**21.20** P20, a failed save, offline. On **R7**, D (375 × 812) sets the network off (`context.setOffline(true)`, after checking `navigator.onLine` is true, as 14.4) and in turn: types a score; confirms a reset; confirms a delete. Expected each time: a plain message that it **wasn't** done (record the words; it may name the connection here), the score, games and list **as before** on D's screen (any number shown at once goes back), and a way to **try again**; with the network back, try again does it once. A, refreshed, sees the change only after the try again. For the delete, D is not moved to "Your rivalries" until it has worked. Put R7 back afterwards (Undo or type its score again). `real-use`; `automated`: `21.20 failures › offline type, reset and delete change nothing and can be tried again`. `live-safe` (typing only, on RL: nothing is saved while offline).

**21.21** P20, a server error and no answer. On R7, make each of the three saves (and the Undo of a reset and of a delete) fail with a **500** (Playwright route), then separately with **no answer** (held until the app gives up; record how long). Expected: as 21.20, never "saved", no spinner forever, and a server error or time-out is **not** blamed on the connection (open point O13 applies). Remove the route and try again: done once. `real-use`; `automated`: `21.21 failures › server error and time-out change nothing`.

**21.22** P20, never twice. On R7: (a) D's typed score reaches the server but its answer is dropped (pass the request on, fail the response); D tries again. Expected: one "Score set" line, and Undo puts back the score from **before** the first attempt. (b) D's reset answer is dropped; in between, A logs a game on A's phone; D tries again. Expected: record whether A's new game survives (it was logged after the first reset reached the server); in any case the reset is applied once: no second reset, one "Reset" line, and the score matches the games list on both phones after refresh. (c) D's delete answer is dropped; D tries again: one delete, D on "Your rivalries"; D's Undo brings R7 back once, whole. (d) A double tap on each confirm button and on Save: one change. `real-use`; `automated`: `21.22 failures › a repeated attempt never applies a change twice`.

**21.23** P21, the screens. On each new screen and state (the score box, its refused-value message, the reset and delete confirmations, the Undo bars, the "Score set" / "Reset" lines, the "deleted this rivalry" message, the failure messages), at **375 × 812 and 1920 × 1080**: axe (as in Markers) with no critical or serious items; Tab and Shift+Tab: every control reachable in a sensible order, focus visible, Enter and Space work, focus held inside an open confirmation and returned to the control that opened it on Cancel; the score box's two fields have labels a screen reader reads with the player's name ("You", "Eden QA"); the confirmations have a dialog role and a name; the new score, the message and the bar are announced (live region) or readable where they changed (record what the build does). Tap targets at least 44 × 44, text at least 15 px, no sideways scroll at 320 px (I17); red and yellow only as round marks (I8). Side by side with the **approved PST-1c design** (`design-spec` from KAS-1770, once approved: open point O17) at both sizes, and its wording word for word. `real-use`.

**21.24** P21, tokens. On the checkout: every colour, size, space, radius and font in the new controls' styles comes from the tokens file of KAS-1550 (S10's tokens, I18): grep the files the branch adds or changes for raw colour values (`#`hex, `rgb(`, `hsl(`, named colours) and raw sizes in `px` / `rem` outside the tokens file; each hit is a finding unless it is a token's own definition. In the running app, the computed colours of the new controls match token values. `automated`; `real-use` (computed styles).

**21.25** P22, deploying changes no data. (a) On the checkout: every migration the branch adds only adds (new tables, columns, indexes, policies or functions); no `DROP`, `TRUNCATE`, `DELETE`, `UPDATE` of existing rows, renamed or retyped column, or `NOT NULL` added to an existing column without a default; migrations already on `main` unchanged (`git diff` shows none edited). (b) On the test copy: the 21.0 record of R1 to R4 (taken on the branch's preview **before** its database change is applied, or on `main`'s preview if that's how the test copy is set up; record which) equals the same record **after** the change is applied and the branch is running: every game, pub, score and breakdown. `automated` ((a)); `real-use` ((b)).

**21.26** P23, the repository. Step 0.2 on `origin/main` and the branch: install from the lockfile without install scripts, type-check, lint and every test suite (`--maxWorkers=2`); counts compared, nothing new failing. `docs/test-scripts/PST-1.md` on the branch contains this PST-1c section matching this document. Every step marked `automated` in 21.1 to 21.22 has a test whose name **starts with its step number** (as named here, or the completion report maps it), present, not skipped, running, and asserting what the step says. Every workflow in `.github/workflows/` would pass; `CLAUDE.md`, `AGENTS.md` and `README.md` followed. `automated`.

**21.27** Live, the scratch rivalry (after the merge, in the live check). Live QA A starts **RL** typing "Blair"; live QA B joins by its link (no account is created). A logs two games with one tap and deletes nothing else. Then the live-safe parts of 21.1, 21.3, 21.4, 21.6 to 21.14, 21.16 to 21.20, in that order, on RL and a "Sam QA" scratch rivalry only. Finally A deletes RL and the "Sam QA" rivalry for good and lets Undo go; A's and B's "Your rivalries" are back to what they were at the start of the run, and the existing live QA rivalry is unchanged (21.19). Never type, reset or delete the existing live QA rivalry or anything that isn't QA's. `live-safe`.

### Coverage, PST-1c

| Check | Steps |
|---|---|
| P1 either player types the score; shows straight away; page stays | 21.1 |
| P2 whole numbers 0 to 999 only; plain message by the box; no change | 21.2 |
| P3 8-ball and 9-ball typed apart; "Your rivalries" shows it | 21.3, 21.5 |
| P4 later games, deletes and Undo move the typed score | 21.4 |
| P5 one "Typed in" line, apart from "Not recorded"; views add up; minus | 21.5 |
| P6 Undo of a typed score, exactly | 21.6 |
| P7 the rival sees it within 5 s, "Score set to … by", date | 21.7 |
| P8 reset confirmation names rival, says what's lost; Cancel | 21.8 |
| P9 after reset: 0–0 both types, empty lists and views, players and pubs kept | 21.9 |
| P10 Undo of a reset, exactly; after it, the reset stays | 21.10 |
| P11 the rival sees 0–0 within 5 s, "Reset to 0–0 by", date; lists 0–0 | 21.11 |
| P12 one tap after a reset shows 1–0 | 21.12 |
| P13 delete confirmation names rival and score, says gone for both; Cancel | 21.13 |
| P14 lands on "Your rivalries"; Undo brings everything back | 21.14 |
| P15 the rival is told, link to the list, can't log into it | 21.15 |
| P16 old address "not found" like a made-up one; unused invite doesn't work | 21.16, 21.17 |
| P17 before the rival joins, the starter can do all three | 21.17 |
| P18 only the two players; signed out and others get "not found"; Undo by who did it | 21.18, 21.14 |
| P19 other rivalries untouched | 21.0, 21.19 |
| P20 offline, server error, no answer; nothing changed; try again; never twice | 21.20, 21.21, 21.22 |
| P21 design rules, tokens, design spec, phone and laptop, keyboard, screen reader | 21.23, 21.24 |
| P22 database change only adds; data unchanged by deploying | 21.25 |
| P23 repository rules, checks, the script in the repository, step numbers in test names | 21.26, 0.2 |

Live-safe, PST-1c (on RL and a "Sam QA" scratch rivalry only, 21.27): 21.1, 21.3, 21.4, 21.6, 21.7, 21.8 (Cancel), 21.9, 21.10, 21.11, 21.12, 21.13 (Cancel), 21.14, 21.16 (address part), 21.17, 21.18 ((a), signed-out (b)), 21.19 (look only), 21.20 (typing only).

**What isn't something a user does and sees:** **P22** (that a database change only adds) and **P23** (the repository's rules and checks) are checked on the checkout (21.25 (a), 21.26). P22's second half, "existing games, pubs and scores are unchanged by deploying it", is also checked as a user on the test copy (21.25 (b)). P21's "read from the tokens with no raw colours or sizes" is partly a code check (21.24). Every other check is tested through the interface.

## Coverage

| Check | Steps |
|---|---|
| 1 | 1.1–1.4 |
| 2 | 2.1, 2.1a, 2.2–2.5 (with 3.1, 3.2 run inside 2.1a) |
| 3 | 3.1–3.4, 16.2 (changed by PST-1b; now T1 to T4, 20.1–20.10, 20.17) |
| 4 | 3.1, 4.1–4.4, 11.2 (venue no longer required: T2, T3) |
| 5 | 5.1 |
| 6 | 6.1–6.3 |
| 7 | 7.1–7.3 |
| 8 | 8.1–8.2 (no detail required: T2, T3) |
| 9 | 9.1–9.5 |
| 10 | 10.1–10.4 |
| 11 | 11.1–11.3 |
| 12 | 12.1–12.3, 2.5 |
| 13 | 13.1–13.2 |
| 14 | 14.1–14.4 |
| 15 | 0.3, 15.1 |
| 16 | 16.1–16.4 |

| Interface check (S10) | Steps |
|---|---|
| I1 3 taps same pub, 4 another; today and the switch's type preset | 19.1, 3.2, 4.2 |
| I2 tapped winner and last venue chosen | 19.2, 3.2, 4.1, 4.2 |
| I3 five choices and Save game on screen with three venues | 19.3 |
| I4 foot "Pick how it was won." then the sentence | 19.4, 3.4 |
| I5 the two lists; changing type clears | 19.5, 7.1, 7.3, 17.2 |
| I6 rival's typed name, "hasn't joined yet", then account name | 19.6, 2.1–2.3 |
| I7 You on the left; starter red, joiner yellow | 19.7, 2.2, 2.3 |
| I8 red and yellow only as round marks | 19.8 |
| I9 leader chalk, other muted, level both chalk; state line | 19.9 |
| I10 9-ball's own numbers, five ways even at 0 | 19.10, 6.1 |
| I11 no games: 0 and 0, the line, the buttons, no lists | 19.11, 2.1 |
| I12 offline: sheet, choices, message, Try again, not counted | 19.12, 14.1 |
| I13 bar text, Undo, 8 seconds, not over the winner buttons | 19.13, 10.1, 10.3 |
| I14 row on the winner's edge; "edited by you / <name>" | 19.14, 9.1–9.5 |
| I15 nothing of the rivalry on no-access, used-invite, signed-out | 19.15, 2.5, 11.3, 12.1, 13.1 |
| I16 side by side at 1000 px and wider, one column below | 19.16, 16.1 |
| I17 44 px, 15 px, no sideways scroll at 320 | 19.17, 3.2 |
| I18 every colour, size and space from the tokens file | 19.18, 18.1 |
| I19 no advert or space for one | 19.19, 15.1, 0.3 |

Also: side by side with every approved picture 18.2; approved wording 18.3.

Live-safe steps: 1.2, 1.3, 2.3, 5.1, 6.2, 10.3, 13.1, 14.1, 15.1, 17.3, 19.15, 19.19; PST-1b: 20.1, 20.2, 20.4 (a, b), 20.8, 20.11, 20.13; PST-1c: see "Live-safe, PST-1c" (21.27, on QA's own scratch rivalries only).

## Environment needs (for the PR's Environment section)

- A test copy of the branch QA can reach (open point O1), with its address and how to prove its commit.
- Every setting the app needs (database, sign-in service, secret for sessions) on the test copy and on live, and the database changes applied to both.
- Whether sign-up sends a confirmation email (open point O4).
- PST-1c: any database change the branch adds, applied to the test copy **after** QA has recorded R1 to R4 (21.0, 21.25 (b); open point O19), and to live before the merge.
- QA accounts A to D on the test copy, and A, B and C plus a QA rivalry A–B on live (open point O5).

## Open points for the Delivery Manager

**Settled (revision 3):** O6 and O10 by the Delivery Manager (library revision 10: a used link can't add a third player; no offline queue); O1, O4, O5: test copy is a Vercel preview on a QA branch with its own test database, email confirmation off, live QA accounts A to C (set up in the first back-end task, KAS-1562). O11 by the approved screens: the account name is asked at sign-up (name, email, password), and an empty rival name is refused with "Type your rival's name, so the score can say who you're playing." O12 by I5: changing the type in the edit sheet clears the "won by" (19.5).

- **O1, test copy.** Pool Score Tracker has no test copy yet, so the real-use run would be "not verified". Recommend a Vercel preview for a fixed QA branch with a protection bypass and its own test database (not the live one), plus the network allow-list for the preview address and the database's or sign-in service's public address, as for Fashun.
- **O2 (superseded by PST-1b, revision 4):** the stopwatch is withdrawn; 20.17 replaces it on real phones.
- **O2, check 3's stopwatch** (old text) can't be done by QA: a scripted run isn't human speed. Recommend a person does 3.3 on their phone during the live check (three tries, under 10 s each), or the check is reworded to "at most 5 taps", with QA's scripted time as supporting evidence.
- **O3, check 16's real devices.** QA's sandbox has Chromium only (no WebKit, no real phones). Recommend 16.3 (iPhone Safari) and a real Android run are done by a person in the live check, with the same short list of actions as 16.2.
- **O4, sign-up email.** If sign-up needs an email link, QA can't receive it. Recommend email confirmation off on the test copy, or a QA inbox the team can read.
- **O5, live accounts.** Live checks never create accounts. Recommend three live QA accounts (A, B, C) and an A–B QA rivalry, made once with Kasper's card, with their logins as QA settings like Fashun's.
- **O6, used invite links.** The pitch doesn't say what happens when a third person opens an invite link after it was accepted. I've written 2.5 as "refused", from the privacy promise (Q11). Confirm, or say if links should stay open.
- **O7, an "all games" view.** The pitch asks for an 8-ball and a 9-ball view. If the build adds a combined view, 7.2 checks its numbers; otherwise it isn't expected.
- **O8, future dates.** Check 8 covers earlier days only. 8.2 accepts either refusing or allowing a future date; say if one is wanted.
- **O9, direct data access.** If the app's database is called from the browser, 12.3 is needed and the access rules there are the real protection.
- **O10 (superseded by PST-1b T4, revision 4):** the score shows at once and goes back if the save fails; try again is one tap. Still no queue that saves later without the player.
- **O10, offline queueing.** (old text) Check 14 says the game "isn't shown as logged". I've read that as: no offline queue that saves later. If the team wants a queue, the check needs rewording.
- **O11, names (revision 2).** Check 2 needs a name on each player's own account (B's replaces the typed "Blair"), but check 1 mentions only email and password. Say where the account name is set (at sign-up, or a profile step) so 1.1 and 2.2 enter it there. I've written an empty rival name in 2.1 as refused with a plain message; confirm, or say if it may be left blank.
- **O12, changing a game's type (revision 2).** With two lists, editing an 8-ball game won by "clean black" to 9-ball leaves a "won by" that isn't in the 9-ball list. 9.3 avoids this (G5 is "opponent conceded", in both lists). Say what should happen (the edit form asks for a new "won by", I'd recommend); until then QA doesn't test it.
- **O13, the not-saved message for a server error (revision 3).** The approved screens have one not-saved message, "Not saved. Check your connection and try again. Your choices are still here." (I12, for the network off). Step 14.2 (from pitch check 14 and QA's rule that a message mustn't hide a different cause) fails a server error or a time-out that says "check your connection". Recommend the same sheet and "Try again" with a wording that doesn't name the connection when the server answered with an error (for example "Not saved. Something went wrong on our side; try again. Your choices are still here."), decided by UX/UI. Until then 14.2 records it as a finding, not a Blocker.
- **O14, a quick second tap (revision 4).** T4 says a game is never counted twice through the save key. It doesn't say whether two quick taps on "I won" are two games or one. 20.10 (d) records what the build does. Recommend: each tap is a game (two games can't really be logged within half a second at the table, but an accidental double tap is undone with the bar's Undo); say if a quick double tap should count once.
- **O15, QA's readings (revision 4).** "Straight away" is read as within 300 ms of the tap while the save is still unanswered. "Logs nothing extra" with "pub may stay empty" is read as: the details don't record the last game's pub (or any "won by") unless the player taps it, which withdraws I2's "last venue chosen". Say if either should be read differently.
- **O16, PST-1b screens (revision 4).** The approved screens (S10) show logging as a sheet. 20.15 compares the rivalry page after a tap side by side and word for word only once PST-1b screens are approved; until then QA checks T1 to T6 as written and reports what the page shows, with screenshots.
- **O17, PST-1c screens (revision 5).** The design for PST-1c (KAS-1770) is still being made. 21.23 compares side by side and word for word with it once Kasper has approved it; until then QA checks P1 to P20 as written and reports what the screens show, with screenshots. The exact words of the messages and confirmations are recorded, not failed, unless they miss what P2, P8, P13 or P15 require.
- **O18, QA's readings (revision 5).** "Straight away" is within 300 ms of Save while the save is unanswered; "a few seconds" of Undo is the existing 8-second bar; "within 5 seconds" for the other player is as check 5, with or without a refresh, recorded either way. On the rival's phone, "Score set to 12–9" is accepted in either player's order as long as it is clear who has which (21.7). Say if any should be read differently.
- **O19, data before and after the database change (revision 5).** P22's "existing games, pubs and scores are unchanged by deploying it" can only be seen if QA records R1 to R4 before the change is applied to the test copy. Recommend the Delivery Manager applies PST-1c's database change to the test copy only after QA confirms the 21.0 record is taken (or the test copy keeps `main`'s database until then). Otherwise 21.25 (b) is "not verified".

