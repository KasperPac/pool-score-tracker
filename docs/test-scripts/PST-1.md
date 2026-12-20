# Test script: Pool Score Tracker, outcome 1 (a rivalry you can log at the table)

Written by QA on 20 Dec 2026 (KAS-1544), before anything is built, from the 16 acceptance checks in the `pitch` document on KAS-1541 (revision 1), word for word, and the five "won by" values. Project Library: `project-library` on KAS-1539, revision 3, sources S1 and S3 (mandatory) and S2 (reference). No code, design rules or test copy exist yet. The Engineer copies this file to `docs/test-scripts/<CODE>.md` on the branch and writes each `automated` test named here. The names are suggestions; the completion report maps each step to the real test name.

**Revision 2 (20 Dec 2026, KAS-1552):** steps for **check 2** and **check 7** rewritten to the wording the Product Manager gave on KAS-1549 (04:15 UTC) and the Delivery Manager accepted. Check 2: A types the rival's name when starting the rivalry, the page shows "You v <that name>" and A logs games before anyone joins; B then sees those games and their own account name. Check 7: 9-ball has its own five "won by" choices, and each view's breakdown uses its own list. Knock-on only: steps 3.1 and 3.2 are now run inside step 2.1a (before B joins; their content is unchanged); G7's "won by" is now "sank the 9-ball" (clean black isn't a 9-ball choice), so the 9-ball "won by" numbers in 9.3 and 10.3 name it instead of clean black. No other check's steps or numbers change. New open points O11 and O12.

**Revision 3 (20 Dec 2026, KAS-1561):** adds the **19 interface checks** from the approved screens (`design-spec` on KAS-1551, revision 84279e31, section "Acceptance checks for the interface"; Project Library on KAS-1539 revision 10, source S10, approved by Kasper on the mockup card, 04:58 UTC). They are numbered **I1 to I19** here, so they don't clash with the pitch's checks 1 to 16. New steps: **19.1 to 19.19** (one per interface check), **18.2 and 18.3** (side-by-side with the approved pictures, and the approved wording), and **18.1** rewritten now that a design system exists. The pitch's checks keep their steps; these steps are made **more exact** by an interface check, and say so with "(more exact, I<n>)": 2.1, 2.2, 2.3, 2.5, 3.2, 3.4, 4.1, 4.2, 6.1, 7.1, 7.3, 9.1 to 9.5, 10.1, 10.3, 11.3, 12.1, 13.1, 14.1, 16.1, 17.2. No game, venue or score number changes. One new player-free rivalry, **R3** ("You v Sam", never joined), for the three-venue sheet (I3). Open points O1, O4, O5, O6, O10 are now settled by the Delivery Manager, and O11 and O12 by the approved screens; new O13 (the not-saved message for a server error).

**Outcome (word for word):** A signed-in player starts a rivalry, invites their rival, and both log games at the table. Each sees the running score: overall, by venue and by how games were won, with 8-ball and 9-ball kept apart.

**The "won by" values (exact; revision 2 from KAS-1549):**
- **8-ball (five):** clean black; opponent potted the black early; opponent fouled on the black; opponent conceded; other.
- **9-ball (five):** sank the 9-ball; 9-ball on the break; opponent fouled three times in a row; opponent conceded; other.

"Opponent conceded" and "other" are in both lists. The other three of each list belong to that game type only.

**Out of scope (pitch no-gos):** nights and night winners, streaks, last 10 games, extras B to J, "race to N", maps, venue addresses, ratings, leagues, public profiles, anything paid. If any of these appears in the build it is a scope finding.

## Markers

- `automated`: a test in the repository that the Engineer writes (unit, API or browser), or a command QA runs on the checkout. QA runs it in the review and reads its assertions. A skipped test is not evidence.
- `manual`: QA does it in the real-use run, in headless Chromium (Playwright) on the branch's test copy, through the real interface, signed in as the player the step names. Each player has their own browser context (their "own phone"). Screenshots at the end of every step at desktop 1920 × 1080 and phone **375 × 812** (the checks name 375 px; this replaces the usual 390 × 844 for this product), named `<CODE>-step-<n>-<desktop|phone>-<pass|fail>.png`, plus one of every failure. Every server call answers without a 5xx (browser network log and the test copy's server log). axe (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on every distinct screen; Tab through each new screen by hand.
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

**3.1** Check 3 and check 4 (first part). A, at 375 × 812, on R1, logs G1: winner A, types the new venue "The Royal", won by "clean black". Before saving, check that today's date and 8-ball are already chosen. Expected: G1 shows in R1's games with today's date, 8-ball, The Royal, clean black, winner Alex QA; the score shows A 1, B 0. `manual`.

**3.2** Check 3. A logs G2 from the R1 page, picking The Royal from the list. Count every tap (Playwright click or tap) from the rivalry page until the game shows as logged, saving included; no typing. Expected: **5 taps or fewer** (the pitch); exactly, **3 taps**: "Blair won", the "won by" choice, **Save game** (more exact, I1, step 19.1). The sheet opened with Blair chosen, today's date, 8-ball and **The Royal** (G1's venue) already chosen (I2); no sideways scrolling and every control fully on screen at 375 px; each tap target at least **44 × 44** CSS px (more exact, I17). Record the tap count and the scripted time. `manual`; `automated`: `log game › phone flow takes at most 5 taps with today and 8-ball preset`.

**3.3** Check 3, the stopwatch. A person on a phone at the table (or a 375 px phone) logs one game from the rivalry page, picking a known venue, with a stopwatch. Expected: under 10 seconds, three tries, every try under 10 s. `by a person` (open point O2). QA's scripted run in 3.2 is supporting evidence only, not this check.

**3.4** Failure paths: try to save a game with no "won by", and (in a rivalry with no venue yet, R3 before its first game) with no venue. The sheet always opens with a winner chosen, so "no winner" can't be reached through the screens; it is covered by the automated test. Expected (more exact, I4): before a "won by" is chosen the foot of the sheet reads **"Pick how it was won."** (with no venue too: **"Pick where, and how it was won."**); **Save game** stays live, and pressing it saves nothing; the score is unchanged. `manual`; `automated`: `log game › required fields are checked`.

### Check 4: venues are remembered, capitals don't make a second one

**4.1** Check 4. B, on R1, logs G3 (winner A, types the new venue "Kings Cue", opponent fouled on the black), then G4 (winner A, picks **The Royal**, clean black). Expected: when B starts G4 the venue list offers both The Royal and Kings Cue, and the sheet opens with **Kings Cue** (G3's venue) already chosen, so B taps The Royal (more exact, I2); both games show. `manual`; `automated`: `venues › a typed venue is offered next time`.

**4.2** Check 4. A logs G5 (winner B, picks Kings Cue, opponent conceded), counting taps: the sheet opens with The Royal (G4's venue), so G5 takes exactly **4 taps** ("Blair QA won", Kings Cue, "You conceded", Save game) (more exact, I1, I2). Then G6 (winner A, **types** `the royal` in lower case, other). Expected: G6 is saved against the existing venue (shown as The Royal); the venue list still has exactly two entries, The Royal and Kings Cue; the score-by-venue table has one Royal row. Repeat the typing with `THE ROYAL` and ` The Royal ` (spaces around) in the form, then cancel: the form offers the existing venue rather than a new one. `manual`; `automated`: `venues › names match regardless of capitals and surrounding spaces`.

**4.3** Check 4, separation (check 11 completes it): the venue list belongs to the rivalry. Checked in 11.2.

**4.4** Edge input: in a scratch game (deleted afterwards), type the venue `O'Malley's Bar & Café` and a 60-character name. Expected: shown exactly as typed (no `?`, `&amp;` or broken characters) in the form, the game list and the score table, on both desktop and phone, without breaking the layout. An empty or spaces-only venue is refused. Delete the scratch game and confirm its venue does not distort scores. `manual`.

### Check 5: the rival sees it within 5 seconds

**5.1** Check 5. A and B both have R1 open on their own phones (two browser contexts). A logs a game (this can be G5 in 4.2). Start a timer when A's screen shows the game as logged; B refreshes R1. Expected: within 5 seconds of A's save, B's refreshed page shows the new game and the new score. Record the time. `manual`; `automated`: `sync › the rival's reload shows a new game`. `live-safe` (QA rivalry; the game is deleted afterwards).

### Check 6: the score page matches the tally

**6.1** Check 6. After G1 to G6, A opens R1's score page, 8-ball view. Expected, every number: overall A 4, B 2; The Royal A 3, B 1; Kings Cue A 1, B 1; won by for A: clean black 2, opponent potted the black early 0, opponent fouled on the black 1, opponent conceded 0, other 1; for B: clean black 0, opponent potted the black early 1, opponent fouled on the black 0, opponent conceded 1, other 0 (more exact, I10 and the approved score page: all five ways are listed, each zero shown as **0**, not a dash or left out). Each number is next to the right player (on A's phone, A is "You" on the left; I7). `manual`; `automated`: `score › overall, by venue and by won-by from a known game set`.

**6.2** Check 6. B opens the same score page. Expected: the same numbers. `manual`. `live-safe` (view of the QA rivalry's numbers against a tally QA keeps).

**6.3** Calculation edge cases (unit level): a rivalry with no games (zeros or an empty state, no error, no divide-by-zero "NaN%" if win rates are shown); one game; 200 games across 10 venues, every "won by" value and both types, where the totals equal the counts and every game is counted (no page-size cut-off). `automated`: `score › empty, single and 200-game rivalries`.

### Check 7: 8-ball and 9-ball kept apart

**7.1** Check 7. B opens the log-game form on R1 and chooses **9-ball**. Expected: the "won by" choices are exactly the five 9-ball ones, as B sees them with B as winner (more exact, I5): **Sank the 9-ball; 9-ball on the break; Alex QA fouled three times in a row; Alex QA conceded; Other**; none of clean black, opponent potted the black early or opponent fouled on the black. B logs G7 (winner B, Kings Cue, **sank the 9-ball**). Expected, 9-ball view: overall A 0, B 1; Kings Cue A 0, B 1; The Royal no 9-ball wins; its "won by" breakdown lists the five 9-ball choices and no 8-ball-only one: B sank the 9-ball 1, everything else 0; A all 0. 8-ball view: exactly as in 6.1, its breakdown listing the five 8-ball choices and no 9-ball-only one. `manual`; `automated`: `score › a 9-ball game counts only in the 9-ball view`, `score › each view's won-by breakdown uses its own list`.

**7.2** Check 7, the reverse: the 9-ball view before G7 showed no wins (6.1 records it); after G7 the 8-ball numbers still match 6.1, so none of G1 to G6 count in 9-ball. A opens the log-game form with **8-ball** chosen: the "won by" choices are exactly the five 8-ball ones, none of sank the 9-ball, 9-ball on the break or opponent fouled three times in a row; A cancels, nothing saved. If the build also has an "all games" view, it shows A 4, B 3 and is labelled clearly (open point O7). `manual`; `automated`: `log game › won-by choices follow the game type`.

**7.3** Check 7, switching and bad input. In the log-game form A chooses 8-ball and "clean black", then switches to 9-ball. Expected (more exact, I5): "clean black" is **cleared**, the foot reads "Pick how it was won." again, and only the 9-ball list shows; the form can't save a 9-ball game won by "clean black". The same the other way: 9-ball and "9-ball on the break", then 8-ball. "Conceded" is **cleared too** when the type changes, although it is in both lists. A cancels; nothing saved, scores as in 7.1. A save request for a 9-ball game won by "clean black", and an 8-ball game won by "sank the 9-ball" (sent as A, copied from A's network log with the value changed), is refused with a 4xx and saves nothing; no 5xx. B opens G7's edit form: 9-ball, with the 9-ball list and "sank the 9-ball" chosen; B cancels. `manual`; `automated`: `log game › a won-by from the other game type is refused`.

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

**14.1** Check 14. A, on R1 at 375 px, opens the log-game form; turn the network off (`context.setOffline(true)`); pick winner, venue and won by; save. Expected (more exact, I12): the sheet stays open with **every choice kept** and shows **"Not saved. Check your connection and try again. Your choices are still here."**; the button reads **"Try again"**; the game is **not** shown in the games list or counted in any score. Turn the network on and refresh: the game is not there (nothing was saved twice or silently later; open point O10 if the build queues games offline). B's view unchanged. `manual`; `automated`: `log game › offline save shows a not-saved message`. `live-safe`.

**14.2** Check 14, a server that answers with an error: with the network on, make the save request fail with a 500 (Playwright route) and, separately, never answer (time out). Expected: the same plain not-saved message, not a spinner forever, not "saved"; the message doesn't blame the wrong cause (no "you're offline" for a server error). The approved screens have only the connection wording; see open point O13. `manual`; `automated`: `log game › server error shows a not-saved message`.

**14.3** Check 14 for edits and deletes: offline, A edits G4's winner, then deletes G6. Expected: each shows a plain not-saved or not-deleted message; after refresh online, G4 and G6 are unchanged and the score is as at the end of check 10. `manual`.

**14.4** Before 14.1, check in the page that `navigator.onLine` is true in the sandbox; if it is false before going offline, record the environment problem rather than a product failure. `manual`.

### Check 15: no ads

**15.1** Check 15. On every page reached in this run (home, sign up, sign in, rivalry list, rivalry, log game, edit game, score page in both views, invite page, not found, no access): no ad, sponsored block or ad placeholder is visible, and the network log has no request to an ad service (the domains in 0.3). `manual`; plus 0.3 `automated`. `live-safe`.

### Check 16: phone and laptop browsers

**16.1** Check 16, laptop: steps 1 to 15 run in desktop Chromium at 1920 × 1080. Expected: everything usable, no layout break; the score rows sit beside the games and there is no "See the full score" row (more exact, I16; step 19.16). `manual`.

**16.2** Check 16, Android Chrome (approximation): steps 2.2, 3.1, 3.2, 5.1, 6.1, 9.1, 10.1 and 14.1 run in Chromium with phone emulation at 375 × 812, touch on (`hasTouch`, `isMobile`). Expected: all pass, taps not clicks. `manual`. A real Android phone is `by a person` (open point O3).

**16.3** Check 16, Safari on iPhone: the same steps as 16.2 on a real iPhone in Safari: sign in, open R1, log a game, see the score, edit, delete and undo. Expected: all work; the date control and the venue list are usable; nothing hides under the iPhone's toolbar. `by a person`; QA's sandbox has no WebKit, so QA records it as not verified unless O3 is settled.

**16.4** The keyboard and screen-reader basics on every new screen (laptop): every control reachable by Tab in reading order, focus visible, Enter and Space work, the winner and "won by" choices have names a screen reader reads (the player's name, the full "won by" wording). axe: no critical or serious items. `manual`.

### Every page and call; clean-up

**17.1** Across the whole run: no 5xx in the browser network log or the test copy's server log; no page shows an error state except the deliberate not-found, no-access and not-saved ones. `manual`.

**17.2** Visible text: plain, consistent wording; the 8-ball and 9-ball "won by" values exactly as in the approved screens (the sheet's wording naming the loser, and the short list forms, both listed under "Players and data"; more exact, I5); names and venues correctly encoded. `manual`.

**17.3** Clean-up: delete R1, R2 and R3's games through the app if the build allows; leave the QA accounts. On live, delete every game and venue QA logged in the run and check the QA rivalry's numbers are back to the baseline recorded at the start. `manual`. `live-safe`.

### The source

**18.1** The source (rewritten in revision 3). The approved sources are now: the tokens file `poolscore-tokens.css` and the `design-rules` document on KAS-1550 (revision 1, attachment b4db03a7; library S9), and the approved screens on KAS-1551 (`design-spec` revision 84279e31, 72 pictures; S10). In the code: the build **loads** `poolscore-tokens.css` (byte-identical to attachment b4db03a7, or to a later revision the library names) rather than restating its values; see 19.18. `automated` (QA's own check on the checkout).

**18.2** Side by side with the approved pictures. For every screen and state in the spec's table (sign up, its errors and "taken", sign in, its error and "required"; Your rivalries, empty, start, start error, account; Invite, copied; Join, used; Rivalry, empty, 9-ball empty, loading, didn't load, no access, all games, the rival's view, long scores and names; Log a game, ready, new venue, its error, not saved, 9-ball; Score in both types; Edit; Undo after delete and after save), QA brings the build to the same state with the test data and takes a screenshot at **375 × 812 and 1920 × 1080**, then puts it beside `poolscore-<screen>-<state>-<375|1920>.png`. Expected: the same blocks in the same order, the same words (with our test names in place of "Sam" and the sample numbers), the same one chalk-filled main action, the same top-bar back link. A block missing, added or moved is a finding; a different number or name from the test data is not. "Loading" and "didn't load" are reached by slowing or failing the rivalry's data request (Playwright route). The ten differences from the design rules listed in the spec are the approved design, not findings. `manual`. Screenshots named `<CODE>-step-18.2-<screen>-<state>-<desktop|phone>-<pass|fail>.png`.

**18.3** Approved wording. Every string in the spec's "Copy" section that the run reaches appears word for word (with the test names): the state lines, the "hasn't joined yet" line, "Who won?", "Where?", "How was it won?", the two foot prompts, the sentence, both "won by" lists in both forms, every error message, the no-access text and the three bar texts. Bad input reaches the errors: sign-up email `alex@` and a 7-character password ("Too short. Use at least 8 characters."); A's email again ("There's already an account with this email. Sign in instead, or use another email."); a wrong password ("That email and password don't match. Check both and try again."); an empty new venue ("Type the venue's name, or pick one from the list."). `manual`; `automated`: `copy › error messages match the approved wording`.

### Interface checks (approved screens, I1 to I19)

Run at the point each step names, so the R1 numbers stay as in the game table. Phone is 375 × 812 unless a step says otherwise. Measurements use the page's own element boxes and computed styles (Playwright `boundingBox()` and `getComputedStyle`) on what is on screen.

**19.1** I1. Run as step 3.2 (G2, same pub) and in step 4.2 (G5, another listed pub). A, at 375 × 812, starts on R1's page and counts taps until the "Game saved" bar shows. Expected: G2 at the same pub as the last game in **3 taps** (winner, "won by", Save game); G5 at a different listed pub in **4** (winner, pub, "won by", Save game). In both, today's date and the game type showing on the page's switch were already chosen. Also, with the page's switch on **9-ball**, A taps "I won": the sheet opens on 9-ball with the 9-ball choices; A presses Cancel, then reopens and presses **Escape**: each closes the sheet, nothing saved, focus back on the button that opened it. `manual`; `automated`: `log game › same pub in 3 taps, another listed pub in 4`.

**19.2** I2. Run in steps 3.2, 4.1 and 4.2. Each time the sheet opens, the winner tapped on the page ("I won" or "<rival> won") is the one chosen in "Who won?" (the only filled block at the top) and the last game's venue is chosen in "Where?": The Royal for G2 (after G1), Kings Cue for G4 (after G3), The Royal for G5 (after G4). "The last game" is read as the last one logged in this rivalry by either player: G4 was logged by B on B's phone, and A's next sheet (G5) still opens with its venue. If the build reads it as the last one this player logged, that is a finding against I2. In a rivalry with no games (R3 before its first game) no venue is chosen. `manual`; `automated`: `log game › sheet opens with the tapped winner and the last venue`.

**19.3** I3. A starts **R3** (rival typed as "Sam", never invited) and logs three games, one each at the new venues The Royal, Coopers Arms and The Bowlo (8-ball, any "won by"). At 375 × 812 A taps "I won". Expected, without scrolling inside the sheet (its scroll position is 0): all five "won by" choices and **Save game** are fully inside the viewport (each box's top ≥ 0 and bottom ≤ 812) and not covered by another element (the topmost element at each box's centre is that control). Repeat with 9-ball. Screenshot `<CODE>-step-19.3-phone-<pass|fail>.png`. Not checked on a 667 px phone (the spec says the sheet scrolls there). `manual`.

**19.4** I4. In the sheet for G2 (step 3.2) before choosing a "won by": the foot reads **"Pick how it was won."** and its height doesn't change when the sentence replaces it (no jump: Save game's box keeps its position). After the choice the foot reads the sentence, on A's phone **"Blair won at The Royal. You potted the black early."** (the spec's pattern: "<winner> won at <venue>. <won by>."). In G1 (step 3.1, A won, clean black): "You won at The Royal. Clean black." `manual`; `automated`: `log game › the foot says what is missing, then the sentence`.

**19.5** I5. Run in steps 7.1 to 7.3. With 9-ball chosen, the five choices are exactly (A's phone, A as winner): **Sank the 9-ball; 9-ball on the break; Blair QA fouled three times in a row; Blair QA conceded; Other**. With 8-ball: **Clean black; Blair QA potted the black early; Blair QA fouled on the black; Blair QA conceded; Other**. Changing the type in the sheet clears whatever "won by" was chosen (including "conceded"). **In the edit sheet too** (settles O12): B opens G4's edit sheet (8-ball, clean black), changes the type to 9-ball. Expected: "won by" cleared, the foot reads "Pick how it was won.", Save changes saves nothing until a 9-ball choice is made; B presses Cancel, G4 unchanged. `manual`; `automated`: `log game › changing the type clears won-by`.

**19.6** I6. Run in steps 2.1 to 2.3 and 11.1. Starting a rivalry asks for "Your rival's name" with the hint "Shown as “You v Sam” until they join with their own name." (with the name typed). Then R1 reads "You v Blair" and **"Blair hasn't joined yet. You can log games now; Blair sees them after joining."**; A's rivalry list row says **"Blair hasn't joined yet"**. After B joins: A sees "You v Blair QA" on R1 and in the list, and no "hasn't joined" line. R3 keeps "Sam hasn't joined yet" through the whole run. `manual`; `automated`: `rivalry › typed rival name until they join, then their account name`.

**19.7** I7. With R1 open on A's and B's phones side by side (after 2.2): on A's phone "You" with the **red** mark on the left and "Blair QA" with the **yellow** mark on the right; on B's phone "You" with the **yellow** mark on the left and "Alex QA" with the **red** mark on the right. The same in the winner buttons ("I won" with your own mark) and the games list. In R2 (after 11.1): A red, Dana QA yellow, on both A's and D's phones, each "You" on the left. Mark colours read from the computed background of the mark elements, compared with the red and yellow tokens. `manual`; `automated`: `rivalry › starter red, joiner yellow, viewer on the left`.

**19.8** I8. On every screen QA reaches at 375 and 1920 (including the error states: sign-up error, start error, new-venue error, not saved), a script lists every element whose computed `color`, `background-color`, any `border-*-color`, `outline-color`, SVG `fill` or `stroke`, or `text-decoration-color` equals the red or the yellow token. Expected: only the round marks (round: `border-radius` 50% or an SVG circle) and none of them carry text; no error text, edge or fill is red or yellow. Also by eye on the screenshots. `manual` (scripted on the page).

**19.9** I9. On R1's page and score page, at these points, the leader's number's computed colour is the chalk token and the other's the muted token; level means both chalk; and the state line says it: after G1 (step 3.1) A 1, B 0 on A's phone: A chalk, Blair muted, "You lead by 1 after 1 game" (or "games"; a plural slip is a Minor wording finding); after G2 (2.1a): both chalk, "Level after 2 games"; after G3 (4.1) on B's phone: Alex QA chalk, B muted, "Alex QA leads by 1 after 3 games"; after 9.1 (8-ball 3–3): both chalk, "Level after 6 games". The leader's number is also heavier (font-weight). `manual`; `automated`: `score › leader colour and state line`.

**19.10** I10. After 9.3, A opens the score with **9-ball** chosen. Expected: overall Alex QA 0, Blair QA 2; Kings Cue 0 and 2; The Royal either not listed or 0 and 0 (no 8-ball number anywhere); "How games were won" lists all five 9-ball ways for each player, zeros shown as 0: Blair QA: Sank the 9-ball 1, 9-ball on the break 0, Three fouls in a row 0, Conceded 1, Other 0; Alex QA all five 0. None of the 8-ball-only ways appears. Before G7 (end of check 6), the 9-ball view shows "No 9-ball games yet." `manual`; `automated`: `score › the 9-ball view uses only 9-ball games and lists all five ways`.

**19.11** I11. R1 straight after 2.1, and R3 straight after it is started: **0 and 0**, "No games yet. Tap who won the first one.", the two winner buttons, and **no lists** (no "Latest games", no venue or "won by" rows, no "See the full score" list content). On the score page of an empty rivalry (phone): no venue or "won by" lists. `manual`.

**19.12** I12. This is step 14.1, at 375 × 812 with every choice made (winner, venue, "won by"); additionally, after "Try again" with the network back on, the game saves **once** (the games list has one new row, the score moves by one), then QA deletes it (a scratch game; the bar is left to go) and checks the score is back as at the end of check 10. `manual`; `automated`: `log game › offline save keeps the sheet and choices`.

**19.13** I13. After a save (step 3.2), a delete (10.1, 10.3) and an edit (9.1): a bar reads **"Game saved"**, **"Game deleted"** or **"Changes saved"** with **Undo**. Time it from the bar appearing to it going: **8 seconds** (accept 7.5 to 9 s for the script's polling). While it shows, its box doesn't overlap the "I won" and "<rival> won" buttons' boxes, at 375 × 812, 375 × 667 and 1920 × 1080; both buttons can still be tapped. Undo inside the 8 seconds restores the game (10.1); after it goes, Undo is not offered. `manual`; `automated`: `undo › bar text and 8-second window`.

**19.14** I14. On R1's games list after check 6: on A's phone, A's wins (G1, G3, G4, G6) sit against the **left** edge (mark on the left) and B's (G2, G5) against the right; on B's phone the other way round. Measured: a row's mark box is in the left or right third of the list. Edited games read "edited by you" or "edited by <the other player>" as in 9.1 to 9.5 (not "edited by Alex QA" on A's own phone). `manual`; `automated`: `games list › row on the winner's side, edited by you or the rival`.

**19.15** I15. The **no-access** page (C opens R1, step 12.1), the **used-invite** page (C opens R1's link, step 2.5) and the **signed-out** page (13.1): the visible text, the top bar, `document.title` and the HTML source contain none of: Alex QA, Blair QA, Blair, The Royal, Kings Cue, "You v", any score line ("lead", "Level after"), any "won by" value or a game date. Network responses searched for the same words (as 12.1). `manual`; `automated`: `access › no rivalry data on no-access, used-invite and signed-out pages`. `live-safe` (signed-out and no-access pages of the QA rivalry).

**19.16** I16. R1 at widths **1920, 1000 and 999** (height 1080), and 375: at 1920 and 1000 the score rows (by venue, how games were won) sit **beside** the games list (their boxes side by side, not overlapping, tops within one row of each other) and there is no "See the full score" row; at 999 and 375, one column: the score rows are not on the page and "See the full score" opens them on their own page. `manual`.

**19.17** I17. At **320 × 640** (and again at 375 × 812 and 1920 × 1080), on every screen reached (each screen in 18.2): every link, button, chip, switch option and field has a box at least **44 × 44** px; every element with visible text has a computed `font-size` of at least **15 px**; `document.documentElement.scrollWidth` is no more than the viewport width (no sideways scroll), and no text is cut off (no element's `scrollWidth` larger than its box where `overflow` is hidden, except the approved "…" on a long rival name, 5-rivalry-long). `manual` (scripted); `automated`: `layout › 44 px targets, 15 px text, no sideways scroll at 320`.

**19.18** I18. In the code (QA reads the branch; not something a user sees, see the list in the report): `poolscore-tokens.css` is loaded unchanged (hash equal to attachment b4db03a7); every other stylesheet, component style and inline style has no literal colour (hex, `rgb(`, `hsl(`, named colours) and no literal size, space, radius or time except the breakpoint `62.5rem` and the three values the spec makes from tokens (`--space-8`, the 72 px top bar as row plus `--space-3`, twice `--border-control`), each written as a `calc()` of tokens. Backed on screen by a script that collects computed colours, font sizes, paddings, gaps and radii on every screen in 18.2 and checks each against the set of token values (and their `calc()` results). `automated` (QA's own check); `manual` (scripted).

**19.19** I19. On every screen in 18.2 and every page in 15.1: no advert, sponsored block, or empty box or space where one would go (side by side with the approved pictures, 18.2, which have none); no request to an ad service (0.3). `manual`; `automated` 0.3. `live-safe`.

## Coverage

| Check | Steps |
|---|---|
| 1 | 1.1–1.4 |
| 2 | 2.1, 2.1a, 2.2–2.5 (with 3.1, 3.2 run inside 2.1a) |
| 3 | 3.1–3.4, 16.2 |
| 4 | 3.1, 4.1–4.4, 11.2 |
| 5 | 5.1 |
| 6 | 6.1–6.3 |
| 7 | 7.1–7.3 |
| 8 | 8.1–8.2 |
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

Live-safe steps: 1.2, 1.3, 2.3, 5.1, 6.2, 10.3, 13.1, 14.1, 15.1, 17.3, 19.15, 19.19.

## Environment needs (for the PR's Environment section)

- A test copy of the branch QA can reach (open point O1), with its address and how to prove its commit.
- Every setting the app needs (database, sign-in service, secret for sessions) on the test copy and on live, and the database changes applied to both.
- Whether sign-up sends a confirmation email (open point O4).
- QA accounts A to D on the test copy, and A, B and C plus a QA rivalry A–B on live (open point O5).

## Open points for the Delivery Manager

**Settled (revision 3):** O6 and O10 by the Delivery Manager (library revision 10: a used link can't add a third player; no offline queue); O1, O4, O5: test copy is a Vercel preview on a QA branch with its own test database, email confirmation off, live QA accounts A to C (set up in the first back-end task, KAS-1562). O11 by the approved screens: the account name is asked at sign-up (name, email, password), and an empty rival name is refused with "Type your rival's name, so the score can say who you're playing." O12 by I5: changing the type in the edit sheet clears the "won by" (19.5).

- **O1, test copy.** Pool Score Tracker has no test copy yet, so the real-use run would be "not verified". Recommend a Vercel preview for a fixed QA branch with a protection bypass and its own test database (not the live one), plus the network allow-list for the preview address and the database's or sign-in service's public address, as for Fashun.
- **O2, check 3's stopwatch** can't be done by QA: a scripted run isn't human speed. Recommend a person does 3.3 on their phone during the live check (three tries, under 10 s each), or the check is reworded to "at most 5 taps", with QA's scripted time as supporting evidence.
- **O3, check 16's real devices.** QA's sandbox has Chromium only (no WebKit, no real phones). Recommend 16.3 (iPhone Safari) and a real Android run are done by a person in the live check, with the same short list of actions as 16.2.
- **O4, sign-up email.** If sign-up needs an email link, QA can't receive it. Recommend email confirmation off on the test copy, or a QA inbox the team can read.
- **O5, live accounts.** Live checks never create accounts. Recommend three live QA accounts (A, B, C) and an A–B QA rivalry, made once with Kasper's card, with their logins as QA settings like Fashun's.
- **O6, used invite links.** The pitch doesn't say what happens when a third person opens an invite link after it was accepted. I've written 2.5 as "refused", from the privacy promise (Q11). Confirm, or say if links should stay open.
- **O7, an "all games" view.** The pitch asks for an 8-ball and a 9-ball view. If the build adds a combined view, 7.2 checks its numbers; otherwise it isn't expected.
- **O8, future dates.** Check 8 covers earlier days only. 8.2 accepts either refusing or allowing a future date; say if one is wanted.
- **O9, direct data access.** If the app's database is called from the browser, 12.3 is needed and the access rules there are the real protection.
- **O10, offline queueing.** Check 14 says the game "isn't shown as logged". I've read that as: no offline queue that saves later. If the team wants a queue, the check needs rewording.
- **O11, names (revision 2).** Check 2 needs a name on each player's own account (B's replaces the typed "Blair"), but check 1 mentions only email and password. Say where the account name is set (at sign-up, or a profile step) so 1.1 and 2.2 enter it there. I've written an empty rival name in 2.1 as refused with a plain message; confirm, or say if it may be left blank.
- **O12, changing a game's type (revision 2).** With two lists, editing an 8-ball game won by "clean black" to 9-ball leaves a "won by" that isn't in the 9-ball list. 9.3 avoids this (G5 is "opponent conceded", in both lists). Say what should happen (the edit form asks for a new "won by", I'd recommend); until then QA doesn't test it.
- **O13, the not-saved message for a server error (revision 3).** The approved screens have one not-saved message, "Not saved. Check your connection and try again. Your choices are still here." (I12, for the network off). Step 14.2 (from pitch check 14 and QA's rule that a message mustn't hide a different cause) fails a server error or a time-out that says "check your connection". Recommend the same sheet and "Try again" with a wording that doesn't name the connection when the server answered with an error (for example "Not saved. Something went wrong on our side; try again. Your choices are still here."), decided by UX/UI. Until then 14.2 records it as a finding, not a Blocker.
