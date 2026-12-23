# Test script PST-2: nights and bragging rights

Copied unchanged from QA's `test-script` document on KAS-1544 (revision 7, section "PST-2: nights and bragging rights (N1 to N28)", steps 22.0 to 22.37). Only QA changes it. The earlier sections are in `PST-1.md`.

## PST-2: nights and bragging rights (N1 to N28)

Added in revision 6 (KAS-1901), from the `pitch` document on KAS-1871 (revision 2d48aef9, 23 Dec 2026), Kasper's start (23 Dec 2026 04:45 UTC, card on KAS-1870). Only the pitch's one sentence and its 28 acceptance checks are used, word for word; nothing about how it is built. The checks are numbered **N1 to N28** here, so they don't clash with checks 1 to 16, I1 to I19, T1 to T7 or P1 to P23. Steps **22.0 to 22.37**.

**Size, for splitting the release round:** **38 new steps** (22.0 to 22.37), about 21 of them live-safe. Check N24 also re-runs every earlier step (1.1 to 21.27, about 126) and is counted separately, in 22.25. Suggested split: **part 1** 22.0 to 22.10 (set-up, nights, streaks, last 10, typed points and reset); **part 2** 22.11 to 22.20 (rounds, badges, house rules, who broke, notes); **part 3** 22.21 to 22.24 and 22.27 to 22.36 (the four follow-ups, the rival's view, privacy, failures, screens, scope, repository); **part 4** 22.25 and 22.26 (N24: the earlier sections and the before-and-after scores). 22.37 is the live check.

**Outcome (word for word, "In one sentence"):** you and your rival see who won each night at each pub, who is on a streak, your last 10 games, badges, and who has bought the most rounds. You can also save your house rules on the rivalry and, if you want, record who broke, break-and-dish wins and a note on a game, while logging still takes one tap.

**The checks (word for word):**

"A" and "B" are the two players of one rivalry, each on their own phone. Unless a check says otherwise, it uses the 8-ball view.

*Nights*
- **N1.** A and B log 3 games on one date at The Royal (A wins 2, B wins 1) and 2 games the same date at The Fox (B wins both). The nights list shows two nights for that date: "The Royal, A won 2-1" and "The Fox, B won 2-0", each with its date. The newest date is at the top.
- **N2.** A night where each player won 2 games shows as a drawn night. The nights tally (nights won by A, by B, and drawn) matches the tester's own count over at least 4 nights.
- **N3.** Two games logged on one date with no pub show as one night titled "Pub not recorded". When a player adds The Royal as the pub of one of them, that game moves into The Royal's night for that date, and both nights' scores and winners update.
- **N4.** When a game's date is changed to another day, it leaves its old night and joins the night for the new date and pub. Changing a game's winner updates its night's score and winner. Deleting the only game of a night removes the night. Undo of that delete brings the night back.
- **N5.** On a date when both 8-ball and 9-ball were played at one pub, the night appears in each view with only that game type's games and score.

*Streaks and last 10*
- **N6.** With 6 games logged in this order (oldest first): A, A, B, A, A, A, the score page shows the current streak as "A, 3 in a row", A's longest streak as 3 and B's as 1. B then wins a game: the current streak shows "B, 1", and A's longest is still 3.
- **N7.** When an older game's date is changed so that the order of games changes, the current and longest streaks are worked out again from the new order, and match the tester's count.
- **N8.** With 12 games logged, "Last 10" shows the 10 most recent, newest first, each with the winner, date and pub (or "Not recorded"). With 4 games logged, it shows 4. Each player sees it from their own side (won or lost).

*Typed-in points and reset*
- **N9.** A rivalry with 4 logged games has its score typed in as 12-9. The overall score shows 12-9, with the "Typed in" line as now. The nights, streaks, last 10, badges and rounds tally are the same as before the typing, and these sections say they are counted from logged games.
- **N10.** After "Reset to 0-0", both players see no nights, no streak, an empty last 10, no badges and no rounds bought. The house rules are still there. Undo of the reset brings back every night, streak, badge and the rounds tally exactly as before.

*Rounds bought (B)*
- **N11.** On a new rivalry, house rules show the rounds rule as "loser buys after each game". After 5 games (A wins 3, B wins 2: one of them a 9-ball game), both players see "Rounds bought: A 2, B 3".
- **N12.** When a player changes the rounds rule to "after each night", the tally counts one round for each night lost, and none for a drawn night. When it is turned off, the tally is hidden for both players. Turning it back on shows it again with nothing lost.

*Badges (C)*
- **N13.** A player who wins 3 games in a row gets a "3 in a row" badge, shown on the score page with the date it was earned, and seen by both players. The player who logged the game that earned it sees a short line saying so right after logging. The same works for 5 and 10 in a row, and for 10, 25, 50 and 100 wins. (QA may set up the larger numbers on the test copy.)
- **N14.** If a player deletes or edits a game so that the 3 in a row never happened, the badge disappears for both players. Undo brings it back. Typing a score of 100-0 earns no badge.

*House rules (D)*
- **N15.** A new rivalry shows "No house rules yet". A sets foul = "ball in hand", black on the break = "re-rack", and types 300 characters of their own rules, then saves. On B's phone the house rules show the same, with "Changed by A" and the date. B changes the foul to "two shots" and saves; A then sees "two shots" and "Changed by B".
- **N16.** The free-text rules box stops at 500 characters and says so. Line breaks, an apostrophe and an emoji show as typed.

*Who broke and break-and-dish (E)*
- **N17.** On a phone, a player logs a game with one tap, as in outcome 1. In that game's optional details they choose who broke and tick "Break and dish". "Break and dish" can only be ticked when the player who broke won the game. Games logged before this version, and games left blank, show who broke as "Not recorded".
- **N18.** After 6 games with who broke recorded on 5 of them (A broke 3 and won 2, one a break-and-dish; B broke 2 and won 1), the score page shows "A: won 2 of 3 when breaking, 1 break and dish" and "B: won 1 of 2 when breaking, 0 break and dish", plus 1 game with "Not recorded".

*Notes (J)*
- **N19.** A adds a 280-character note to a game. Both players see it on that game in the games list and in Last 10. B edits the note, and the game shows "edited by B". The note box stops at 280 characters and says so. An apostrophe and an emoji show as typed.

*Follow-ups from outcome 1*
- **N20.** When a player resets a rivalry, their screen shows 0-0 at the same moment the "Reset to 0-0" bar appears. The old score doesn't show again. QA repeats this 5 times on a phone.
- **N21.** When a player types a score and taps Undo, their screen shows the previous score within 1 second. QA repeats this 5 times.
- **N22.** When a player switches a game between 8-ball and 9-ball and taps Undo straight away, the game and both scores are back as before within 1 second. QA repeats this 5 times.
- **N23.** With a keyboard only: after a change, when the Undo bar closes by itself, the focus stays on the control that made the change (or on the score, if that control has gone), not the top of the page. A screen reader announces nothing unexpected.

*Must not break, privacy, failure*
- **N24.** Every check of outcome 1's release test script still passes. Every existing rivalry's score is the same after the release as before it.
- **N25.** Within 5 seconds of A saving house rules, a note or who broke, or logging a game that changes a night, a streak or a badge, B refreshes their page and sees it.
- **N26.** A third signed-in player who isn't in the rivalry opens its address, its nights, its house rules or a game's note, and sees "not found" or "no access", with none of its rules, notes, nights or names. A signed-out visitor is sent to sign in and sees none of it.
- **N27.** With the network off on the phone, a player saves house rules, a note or who broke. They see a plain "not saved" message, and the earlier value stays. Nothing shows as saved that wasn't.
- **N28.** It works in Safari on an iPhone, Chrome on Android and a laptop browser. At 375 px every new section fits without sideways scrolling. The new screens match the outcome 2 mockups Kasper approves (design review against them and direction B's design rules).

**How QA reads some words** (say if you want them read differently, open point O21):
- **"A" and "B"** in the checks are the players of the rivalry the step names; on a player's own phone they are "You", on the left (I7), so "The Royal, A won 2-1" reads "The Royal, You won 2–1" on A's phone and "The Royal, Alex QA won 2–1" on B's. The hyphen or dash in a score is accepted either way.
- **"Within 5 seconds"** (N25): as 21.7, timed from the save's answer on A's phone to B's refreshed page showing it.
- **"Within 1 second"** (N21, N22): from the Undo press to the previous numbers on screen, on the test copy with the network as it is (no added delay), and still there 10 seconds later.
- **"At the same moment"** (N20): 0–0 is on screen within **100 ms** of the bar appearing (either order), and from then until 10 seconds after, the old score is never on screen (watched in the page at every change, not only by screenshots).
- **"Short line"** (N13): any visible text that names the badge, on the logger's screen within 2 seconds of the tap, in the bar or beside the score (record where and the words).
- **The order of games** for streaks, nights and Last 10: by date, then the order the games were logged that day (the pitch's "Order of games"). All of this section's games are logged by one tap on the run day and then, where the tables say, moved to an earlier date in their details; so within a date, the order logged is the order in the tables.

### Players and data for PST-2

Players A (Alex QA), B (Blair QA), C (Casey QA) and D (Dana QA) as in "Players and data"; E (Eden QA) as in PST-1b. All rivalries below are new, so R1 to R7 keep their numbers (they are N24's "existing rivalries"). Dates: **D0** is the run day, **D−1** the day before, and so on. Every game is 8-ball unless the table says 9-ball; "won by" is left empty unless said.

| Rivalry | Players | Used for |
|---|---|---|
| **R8** | A starts it typing "Blair"; B joins. | nights, Last 10 (N1 to N5, N8) |
| **R9** | A starts it typing "Blair"; B joins. | streaks, the 3-in-a-row badge and losing it (N6, N7, N8 second half, N13, N14) |
| **R10** | A starts it typing "Blair"; B joins. **No game before 22.11.** | house rules, rounds (N11, N12, N15, N16) |
| **R11** | A starts it typing "Blair"; B joins. | typed-in points, 100–0, reset (N9, N10, N14 last part) |
| **R12** | A starts it typing "Blair"; B joins. **Test copy only.** | the larger badges (N13), set up by 100 taps |
| **R13** | A starts it typing "Blair"; B joins. | who broke, break-and-dish, notes (N17 to N19) |
| **R14** | A starts it typing "Sam"; nobody joins. | the four follow-ups (N20 to N23) |
| **RL2** (live only) | live QA A starts it typing "Blair"; live QA B joins. Made by QA in the **live readiness** run, before the merge; deleted at the end of the live check. | N24's before-and-after on live, "logged before this version" on live (N17), the live-safe steps |
| **RL3** (live only) | live QA A starts it typing "Sam QA"; nobody joins. Made and deleted in the live check. | the live reset steps (N10, N20) |

On live, reset, delete, typing a score and house rules are used **only** on RL2 and RL3, never on anything else.

**R8, the nights table** (logged V1 to V13 in this order; dates set in the details afterwards):

| Game | Logged by | Winner | Pub | Type | Date |
|---|---|---|---|---|---|
| V1 | A | A | The Royal (typed new) | 8-ball | D−3 |
| V2 | B | B | The Royal | 8-ball | D−3 |
| V3 | A | A | The Royal | 8-ball | D−3 |
| V4 | B | B | The Fox (typed new) | 8-ball | D−3 |
| V5 | B | B | The Fox | 8-ball | D−3 |
| V6 | A | A | The Royal | 8-ball | D−2 |
| V7 | B | B | The Royal | 8-ball | D−2 |
| V8 | A | A | The Royal | 8-ball | D−2 |
| V9 | B | B | The Royal | 8-ball | D−2 |
| V10 | A | A | Kings Cue (typed new) | 8-ball | D−1 |
| V11 | B | B | Kings Cue | **9-ball** | D−1 |
| V12 | A | A | none | 8-ball | D0 |
| V13 | B | B | none | 8-ball | D0 |

**R8's nights** (A's side; newest first; on B's phone the names swap):

| State | 8-ball nights | 8-ball tally A / B / drawn | 9-ball nights |
|---|---|---|---|
| **R8-0**, after V13 | D0 Pub not recorded, drawn 1–1; D−1 Kings Cue, A won 1–0; D−2 The Royal, drawn 2–2; D−3 The Royal, A won 2–1; D−3 The Fox, B won 2–0 | **2 / 1 / 2** (5 nights) | D−1 Kings Cue, B won 1–0; tally 0 / 1 / 0 |
| **R8-1**, B adds The Royal to V12 | D0 The Royal, A won 1–0; D0 Pub not recorded, B won 1–0; then as R8-0 from D−1 | **3 / 2 / 1** (6 nights) | as R8-0 |
| V3 moved to D−2 (from R8-1) | D−3 The Royal, drawn 1–1; D−2 The Royal, A won 3–2; others as R8-1 | 3 / 2 / 1 | as R8-0 |
| V4's winner changed to A (from R8-1) | D−3 The Fox, drawn 1–1; others as R8-1 | 3 / 1 / 2 | as R8-0 |
| V10 deleted (from R8-1) | no D−1 night in 8-ball; others as R8-1 | 2 / 2 / 1 (5 nights) | D−1 Kings Cue still there |

**R8's Last 10 at R8-1** (8-ball, newest first, A's side): V13 lost, D0, Not recorded; V12 won, D0, The Royal; V10 won, D−1, Kings Cue; V9 lost; V8 won; V7 lost; V6 won (D−2, The Royal); V5 lost; V4 lost (D−3, The Fox); V3 won (D−3, The Royal). V2 and V1 not shown. 9-ball Last 10: V11 only. Rounds bought at R8-1 (default rule, both types): **A 7, B 6** (recorded, not a check of its own).

**R9, the streak table** (all D0, The Royal, 8-ball, logged in this order):

| Game | Logged by | Winner | After it: current streak; longest A / B |
|---|---|---|---|
| X1 | A | A | A, 1; 1 / 0 |
| X2 | A | A | A, 2; 2 / 0 |
| X3 | B | B | B, 1; 2 / 1 |
| X4 | A | A | A, 1; 2 / 1 (Last 10 shows 4) |
| X5 | A | A | A, 2; 2 / 1 |
| X6 | **B** (taps "Alex QA won") | A | **A, 3 in a row; 3 / 1**; A's "3 in a row" badge, dated D0; B, the logger, sees the short line |
| X7 | A (taps "Blair QA won") | B | **B, 1; 3 / 1** |

**R10, rounds** (logged in this order, The Royal unless said): Q1 A won, D0; Q2 B won, D0; Q3 A won, D0; Q4 A won, **9-ball**, **D−1**; Q5 B won, D0. Then Q6 B won, **The Fox**, **D−2** and Q7 A won, D0 (22.12).

| After | Rule | Rounds bought A / B |
|---|---|---|
| Q1 to Q5 | after each game (default) | **2 / 3** |
| Q1 to Q5 | after each night: D0 The Royal 8-ball drawn 2–2 (no round); D−1 The Royal 9-ball A won 1–0 | **0 / 1** |
| Q6 | after each night (D−2 The Fox, B won) | **1 / 1** |
| Q7, logged while the tally is off | turned back on: after each night (D0 The Royal now A won 3–2) | **1 / 2** |
| Q7 | after each game | **3 / 4** |

**R11, typed points** (logged in this order): M1 A won, The Royal, D−1; M2 A won, The Royal, D−1; M3 A won, The Fox, D0; M4 B won, The Fox, D0. Before typing: nights D0 The Fox drawn 1–1, D−1 The Royal A won 2–0 (tally 1 / 0 / 1); current streak B, 1; longest A 3, B 1; A's "3 in a row" badge (earned by M3, dated D0); Last 10 M4, M3, M2, M1; rounds A 1, B 3; overall 3–1. House rules set by A in 22.0: foul "ball in hand", black on the break "wins", own rules `QA R11 rules`.

**R12, the larger badges** (test copy only; set up in 22.14): A taps "I won" 100 times on R12's page (8-ball, no details), then B taps "Blair QA won" once, then A logs three 9-ball wins.

**R13, who broke** (D0, The Royal, 8-ball, logged in this order; details filled after the tap):

| Game | Winner | Who broke | Break and dish |
|---|---|---|---|
| Y1 | A | A | ticked |
| Y2 | A | A | |
| Y3 | B | A | |
| Y4 | B | B | |
| Y5 | A | B | (tried in 22.18; can't be ticked) |
| Y6 | B | left blank | |

Expected: **"A: won 2 of 3 when breaking, 1 break and dish"**, **"B: won 1 of 2 when breaking, 0 break and dish"**, **1 game "Not recorded"** (on B's phone the same lines with the names as shown there).

**R14, follow-ups:** A logs four games by tap (A, A, "Sam won", A; 8-ball) and one 9-ball win, then types 8-ball 7–5 (22.21 sets it).

**Long values (22.32):** a 60-character pub `The Very Long Named Public House And Billiard Room of Kingsto`, a 280-character note and a 500-character rule with one unbroken 80-character word, and the names Alex QA, Blair QA.

### Steps

**22.0** Set-up and the "before" record. (a) **Before the branch's database change is applied to the test copy** (open point O19 applies again, as O22): on A's phone, record the 8-ball and 9-ball overall, by-pub and how-won numbers, games list and "Your rivalries" line of **R1 to R7** (and B's, D's and E's "Your rivalries"), as text and screenshots. (b) With the branch running: open each of R1 to R7 and check every game shows who broke as "Not recorded" (used in 22.18). (c) Set up R8 (V1 to V13, by one tap each on the logger's own phone, then pub and date in the details), R9 up to X5 (X6 and X7 are logged in 22.6), R11 (M1 to M4, then A's house rules), R13 (by one tap each, details left for 22.18) and R14. When R9 has X1 to X4, take 22.8 (b) and check the streak after each game; then log X5. Check R8-0 and R11's "before typing" numbers on both phones. `real-use`.

**22.1** N1, two nights on one date. On A's phone (375 × 812), R8 at R8-0, 8-ball. Open the nights list. Expected: for D−3, exactly two nights, **"The Royal, You won 2–1"** and **"The Fox, Blair QA won 2–0"**, each with D−3's date (record the date format and the order of the two nights within the date); D0's night is at the top and D−3's at the bottom (newest date first). On B's phone (1920 × 1080): "The Royal, Alex QA won 2–1" and "The Fox, You won 2–0". Opening a night (if the build lets you) lists exactly its games (V1 to V3; V4, V5). `real-use`; `automated`: `22.1 nights › one date at two pubs is two nights, newest first`. `live-safe` (on RL2, with D0 games only).

**22.2** N2, a drawn night and the tally. At R8-0: D−2 The Royal shows as **drawn 2–2** (record the words), giving the night to nobody; D0's "Pub not recorded" 1–1 is drawn too. The tally reads **A 2, B 1, drawn 2** over 5 nights on A's phone, and B 1, A 2, drawn 2 from B's side; it equals QA's own count from the nights list and from the R8 table. Repeated at R8-1 (after 22.3): **3 / 2 / 1** over 6 nights. 9-ball view: tally 0 / 1 / 0. `real-use`; `automated`: `22.2 nights › equal games is a drawn night; tally counts won, lost and drawn`.

**22.3** N3, games with no pub. At R8-0, D0 shows one night titled **"Pub not recorded"** with V12 and V13 (1–1, drawn). B opens V12's details and picks **The Royal**. Expected, without a page load on B's phone and on A's refreshed phone: D0 now has **"The Royal, You won 1–0"** (A's side) and **"Pub not recorded, Blair QA won 1–0"**; the tally is 3 / 2 / 1 (R8-1). The by-pub score moves V12 from "Not recorded" to The Royal (as in PST-1b). `real-use`; `automated`: `22.3 nights › adding a pub moves the game into that pub's night`. `live-safe` (on RL2).

**22.4** N4, date, winner, delete and Undo. From R8-1, each change then put back (bar's Undo or the reverse edit; record which), checking the R8 table's rows on A's phone and B's refreshed phone: (a) A changes **V3**'s date to D−2: D−3 The Royal **drawn 1–1**, D−2 The Royal **You won 3–2**; V3 back to D−3: R8-1 again. (b) B changes **V4**'s winner to A: D−3 The Fox **drawn 1–1**, tally 3 / 1 / 2; back. (c) A deletes **V10**, the only 8-ball game of D−1: the D−1 night is gone from the 8-ball nights list (tally 2 / 2 / 1) and the 9-ball view still shows D−1 Kings Cue; A presses **Undo** on the bar: the D−1 night is back with "You won 1–0", tally 3 / 2 / 1. `real-use`; `automated`: `22.4 nights › date, winner and delete move games between nights; Undo restores`.

**22.5** N5, 8-ball and 9-ball apart. On D−1 at Kings Cue both types were played (V10 8-ball, V11 9-ball). Expected: the 8-ball view's D−1 night is **Kings Cue, You won 1–0** with V10 only; the 9-ball view's is **Kings Cue, Blair QA won 1–0** with V11 only; neither shows a 1–1 or both games. The 9-ball tally counts only that night. Switching views and back changes nothing. `real-use`; `automated`: `22.5 nights › a night shows only its own game type`.

**22.6** N6, streaks. On R9 (X1 to X5 logged), B logs **X6** on B's phone by tapping "Alex QA won". Expected on both phones: current streak **"Alex QA, 3 in a row"** on B's phone and "You, 3 in a row" (or the build's way of naming A on A's own phone; record it) on A's; A's longest **3**, B's longest **1**. Then A logs **X7** by tapping "Blair QA won": current streak **"Blair QA, 1"** (A's phone) / "You, 1" (B's); A's longest still **3**, B's **1**. Check after each of X1 to X7 that the numbers match the R9 table. `real-use`; `automated`: `22.6 streaks › current and longest from the order of games`. `live-safe` (on RL2).

**22.7** N7, reordering by date. From R9 after X7 (all on D0). (a) A changes **X3**'s date to D−1: order X3, X1, X2, X4, X5, X6, X7; expected current **B, 1**, longest **A 5**, **B 1**, and A now has a **"5 in a row"** badge (record its date). (b) B changes **X7**'s date to D−1 too: order X3, X7, X1, X2, X4, X5, X6; current **A, 5 in a row**, longest **A 5**, **B 2**. (c) Both put back to D0: current B, 1; longest A 3, B 1; the "5 in a row" badge gone, "3 in a row" still there. Each state on both phones, matching QA's count from the games list. `real-use`; `automated`: `22.7 streaks › a date change re-orders and re-counts`.

**22.8** N8, Last 10. (a) R8 at R8-1, A's phone: exactly **10** rows, newest first, as "R8's Last 10" (V13 to V3; not V2 or V1), each with won or lost from A's side, the date and the pub, V13 showing **"Not recorded"** for the pub. B's phone: the same 10 games, each from B's side (V13 won, V12 lost, …). The 9-ball view shows V11 only. (b) R9 when only X1 to X4 were logged (in 22.0, before X5): exactly **4** rows, X4 first. `real-use`; `automated`: `22.8 last 10 › ten most recent, newest first, from each player's side`. `live-safe` ((b) on RL2).

**22.9** N9, typed-in points. On R11, save the text of its nights, tally, streaks, Last 10, badges and rounds (before typing). A types the 8-ball score **12–9** (as P1). Expected: the overall score **You 12, Blair QA 9** with the "Typed in" line as in PST-1c (9 / 8 here); nights, tally, streaks, Last 10, the badge and rounds bought are **exactly** the saved text; each of those sections says it is counted from logged games (record the words and where). B's refreshed phone the same. `real-use`; `automated`: `22.9 typed score › nights, streaks, last 10, badges and rounds count logged games only`. `live-safe` (on RL2).

**22.10** N10, reset and Undo. On R11 (12–9 typed, house rules from 22.0), save the full text of every section on both phones, including house rules and "Changed by". **B** chooses Reset rivalry and confirms (as 21.9). Expected on B's phone and A's refreshed one: **no nights**, **no streak**, **an empty Last 10**, **no badges**, **no rounds bought** (record each empty state's words; none shows "0 in a row" as a streak or an error), and the **house rules exactly as before**, "Changed by" unchanged. B presses **Undo**: every night, the tally, both streaks, the badge (same date), Last 10, rounds and the typed 12–9 **exactly** as saved, on both phones. `real-use`; `automated`: `22.10 reset › new sections empty, house rules kept; Undo brings all back`. `live-safe` (on RL3 only: A sets house rules, logs three wins, resets, checks, presses Undo).

**22.11** N11, rounds, default. On **R10** before any game (it is new): house rules show the rounds rule as **"loser buys after each game"** (record where). Take 22.16's first look ("No house rules yet") at the same moment, before anything is saved: both are expected on the same new rivalry (open point O23). Log Q1 to Q5 as the R10 table. Expected on both phones: **"Rounds bought: You 2, Blair QA 3"** on A's phone and "Alex QA 2, You 3" on B's (record the exact words), in the 8-ball **and** the 9-ball view (the tally counts both types). `real-use`; `automated`: `22.11 rounds › one per game lost, across both types`. `live-safe` (on RL2).

**22.12** N12, rounds by night, off and on. On R10 after Q5. (a) A changes the rounds rule to **"after each night"**: **A 0, B 1** (the D0 drawn night counts no round). (b) B logs **Q6** (B won, The Fox, D−2): **A 1, B 1**. (c) B turns the tally **off**: no "Rounds bought" anywhere on either phone (score page, Last 10, nights; the house rules show it off). While off, A logs **Q7** (A won, The Royal, D0). (d) A turns it back **on**: it comes back with **"after each night"**, the rule set before it was turned off (O27, settled): **A 1, B 2**. Then A sets "after each game": **A 3, B 4**. Nothing logged while it was off is missing. (e) On **R8** at R8-1, A sets "after each night": **A 2, B 2**. D−1 Kings Cue is **one night** across both types (V10 8-ball A won, V11 9-ball B won), drawn 1–1, so no round (O26, settled). Showing **A 3, B 3** means it counted two nights, which is a fail. The 8-ball and 9-ball nights lists still show only their own games, as in 22.5. Then put R8 back to "after each game" (A 7, B 6). Each state on both phones after refresh. `real-use`; `automated`: `22.12 rounds › per night counts nights lost, not draws; off hides it; on again loses nothing`. `live-safe` (on RL2).

**22.13** N13, the first badge. In 22.6, right after B logs X6: B's screen shows a **short line** naming the "3 in a row" badge (as "How QA reads"; record the words, where it shows and for how long); A, who didn't log it, sees the badge on the score page (record whether A also gets a line). The score page on both phones shows A's **"3 in a row"** badge with **D0's date**. X7 doesn't take it away. `real-use`; `automated`: `22.13 badges › 3 in a row is shown with its date to both, with a line for the logger`. `live-safe` (on RL2: three wins in a row).

**22.14** N13, the larger badges (test data on the test copy, as the check allows). On **R12**, A taps "I won" **100 times** through the real page (a Playwright loop on the button as A, waiting for each save to answer before the next tap; no database writes, no seed). After the 3rd, 5th, 10th, 25th, 50th and 100th tap: A's screen shows the short line for **3 in a row**, **5 in a row**, **10 in a row** and **10 wins** (the 10th tap earns two; record whether one line or two), **25 wins**, **50 wins**, **100 wins**; no line on any other tap. Then the score page on A's and B's phones lists all seven badges with D0's date. B taps "Blair QA won" once: no new badge, none lost. A logs two 9-ball wins (no 9-ball badge; 8-ball badges unchanged) and a third (a **9-ball "3 in a row"** badge, in the 9-ball view only). `real-use`; `automated`: `22.14 badges › 3, 5, 10 in a row and 10, 25, 50, 100 wins, each type on its own`.

**22.15** N14, losing a badge. On R9 after 22.7 (A has "3 in a row" from X4 to X6). (a) B edits **X5**'s winner to B: A's badge is gone on both phones (refresh B), A's longest 2. B presses **Undo**: the badge is back with the **same date**, longest 3. (b) A deletes **X4**: badge gone (A A B A A B); Undo: back. (c) On R11 (after 22.10's Undo), A types **100–0**: no new badge (no "10 wins" or more), no line, R11's one badge unchanged; A puts back 12–9 with Undo. `real-use`; `automated`: `22.15 badges › worked out from games: edits, deletes and Undo; typed points earn none`.

**22.16** N15, house rules. On **R10** before any house rule (22.11's first look): **"No house rules yet"** on both phones. A sets foul **"ball in hand"**, black on the break **"re-rack"**, types **300 characters** of rules (made up, counted by QA), and saves. B's refreshed phone: the same three values, the text exactly as typed, **"Changed by Alex QA"** and D0's date. B changes the foul to **"two shots"** and saves; A's refreshed phone: "two shots", the rest unchanged, **"Changed by Blair QA"** and the date. No confirm step is needed (record if there is one). `real-use`; `automated`: `22.16 house rules › saved on the rivalry, seen by both, with who changed them`. `live-safe` (on RL2).

**22.17** N16, the rules box. On R10, A types into the free-text box: 499, 500 and 501 characters (typed and pasted); expected: it **stops at 500** and **says so** (record the words, and whether a counter shows), and what is saved is the first 500, never more. Then text with **two line breaks**, an apostrophe (`Blair's break`) and an emoji (🎱): after save and refresh, on both phones, they show **as typed** (line breaks as new lines, `'` not `&#39;` or `?`, the emoji whole). Record how an emoji counts towards 500 (open point O24). `real-use`; `automated`: `22.17 house rules › 500-character limit; line breaks, apostrophes and emoji kept`. `live-safe` (on RL2).

**22.18** N17, who broke. On R13, on A's phone at 375 × 812: each of Y1 to Y6 is logged by **one tap** (as T1: the score changes at once, nothing has to be filled in). In each game's details: choose who broke and, for Y1, tick **"Break and dish"**. Expected: "Break and dish" can't be ticked (disabled, hidden or refused with a plain message; record which) when nobody is chosen as breaker, or when the breaker **lost** (try on Y3, A broke B won, and Y5, B broke A won); changing Y1's winner to B with the box ticked either clears the tick or is refused, and never leaves a break-and-dish on a game the breaker lost (then put Y1 back, box ticked). A save request with break-and-dish for a breaker who lost, sent with A's session past the form, is refused with a 4xx and saves nothing. Y6 shows who broke **"Not recorded"**; so does every game of R1 to R7 (22.0 (b)). `real-use`; `automated`: `22.18 who broke › optional; break and dish only when the breaker won`. `live-safe` (on RL2; RL2's games logged before the merge show "Not recorded").

**22.19** N18, the break figures. R13 after 22.18. Expected on A's phone: **"You: won 2 of 3 when breaking, 1 break and dish"** (or "Alex QA: …"; record) and **"Blair QA: won 1 of 2 when breaking, 0 break and dish"**, and **1 game "Not recorded"**; B's phone the same from B's side. A then logs **Y7** (9-ball, A won, A broke): the 9-ball view shows A won 1 of 1, B no breaks, no "Not recorded" game; the 8-ball lines are unchanged. Y7 deleted afterwards. `real-use`; `automated`: `22.19 who broke › won-when-breaking and break-and-dish per player, per type`.

**22.20** N19, notes. On R13, A adds a **280-character** note to **Y2**, including `Blair's` and 🎱. Expected: both phones (B refreshed) show the note on Y2 in the **games list** and in **Last 10**, exactly as typed. B edits the note (changes one word) and saves: Y2 shows **"edited by Blair QA"** on A's phone (record the words on B's own phone, for example "edited by you"). The box **stops at 280** and **says so** when typing and pasting 281 or more; what is saved is never more than 280. A game with no note shows no empty note box in the list. `real-use`; `automated`: `22.20 notes › 280 characters, seen by both, edited by`. `live-safe` (on RL2).

**22.21** N20, the reset display. On **R14** (A only), at 375 × 812: A resets and confirms; in the page, watch the score and the bar from the confirm press for 10 seconds (a MutationObserver writing each change with its time, as KAS-1826's run did, plus a screenshot every 250 ms). Expected: 0–0 within 100 ms of the "Reset to 0–0" bar appearing; the old 8-ball and 9-ball scores never on screen after that. A presses Undo (scores back) and repeats: **5 resets**, every one passing. Record each run's times. `real-use`; `automated`: `22.21 reset › 0-0 shows with the bar and the old score never comes back`. `live-safe` (on RL3).

**22.22** N21, Undo of a typed score. On R14 (8-ball 7–5), A types a new score (8–5, 9–5, …) and presses the bar's **Undo**, 5 times. Expected each time: the previous score on screen **within 1 second** of the Undo press, and still there 10 seconds later (no flip back); the "Score set" line back as before. Record each time. `real-use`; `automated`: `22.22 undo › a typed score's Undo shows the previous score within 1 s`. `live-safe` (on RL2 or RL3).

**22.23** N22, Undo of a type switch. On R14, A opens a game's details, switches it from 8-ball to 9-ball (and on the next try 9-ball to 8-ball) and presses Undo **straight away** (within 1 second of the switch), 5 times. Expected each time within **1 second** of Undo: the game back in its type with its details, and **both** the 8-ball and 9-ball scores as before; still so 10 seconds later. `real-use`; `automated`: `22.23 undo › a type switch's Undo puts game and both scores back within 1 s`. `live-safe` (on RL2 or RL3).

**22.24** N23, focus when the bar closes. On R14 at 1920 × 1080 and 375 × 812, keyboard only (Tab, Shift+Tab, Enter, Space): (a) log a game with "I won"; (b) save a typed score; (c) save house rules; (d) save a note; (e) delete a game (the control goes). After each, wait for the bar to close by itself (8 s) and read `document.activeElement`. Expected: focus on the control that made the change (for (e), on the score), **not** `body` or the top of the page; the next Tab goes to the next control after it. Record what the page announces: the text put into live regions and any focus move, from the change to 2 seconds after the bar closes; "nothing unexpected" means nothing other than the change's own message and the bar's words, and nothing at all when the bar closes (open point O25). `real-use`; `automated`: `22.24 focus › stays on the control when the Undo bar closes`.

**22.25** N24, outcome 1's checks still pass. Run every earlier step of this document on the branch's test copy, as changed by PST-1b and PST-1c: **1.1 to 19.19, 20.1 to 20.17 and 21.0 to 21.27** (about 126 steps), with their own data (R1 to R7). Expected: every one passes as written there. A step whose expectation the PST-2 checks change (the score page now has new sections; the outcome 1 scope list no longer forbids nights, streaks, Last 10 and extras B, C, D, E and J) is judged against N1 to N28; nothing else may change. `real-use`; `automated` (the repository's existing tests, 22.36). Live: the live-safe steps listed under "Coverage", on RL2.

**22.26** N24, scores the same after the release. (a) Test copy: after the database change and with the branch running, take the 22.0 (a) record of R1 to R7 again: every overall, by-pub and how-won number, game and "Your rivalries" line **equal** to the before record. (b) Live: in the live readiness run (old version), live QA A and B make **RL2**, log four games by tap (with pubs; one typed score 6–4 afterwards) and QA records its numbers; in the live check (merged version), RL2 shows **the same** numbers before anything else is done to it. `real-use`. `live-safe` ((b)).

**22.27** N25, the rival sees it. A and B each have the rivalry open. Timed as in "How QA reads", 5 times each, B refreshing after each: A saves house rules (R10); A adds a note (R13); A records who broke (R13); A logs a game that changes a night (R8, a 9th 8-ball game at The Fox on D0, deleted afterwards), one that changes the current streak and one that earns a badge (R10 after 22.12, whose 8-ball order ends B, A: A logs one win, current streak **A, 2**, then another, A's first **"3 in a row"** on R10; both deleted afterwards). Expected: each time, B's refreshed page shows the change **within 5 seconds**. Record each time, and whether B saw it without refreshing. `real-use`; `automated`: `22.27 sync › the rival's reload shows rules, notes, breaks, nights, streaks and badges`. `live-safe` (on RL2).

**22.28** N26, no one else. (a) **C** (signed in, in none of them) opens the addresses of **R8**, R8's nights (if it has its own address), **R10**'s house rules and **R13**'s Y2 note (if they have their own), each copied from A's address bar, and each request A's phone made to read nights, streaks, badges, house rules, notes and break figures (from A's network log). Expected: the same "not found" or "no access" page and answer as for a made-up id of the same shape (status and body; record them), with **none** of R10's rules, R13's notes, R8's nights or any player's name in the page or any response. (b) Signed out: each address goes to **sign in**, and no response holds any of it. (c) As C and signed out, replay A's requests that save house rules, a note and who broke: refused the same way; nothing changes on A's refreshed page. (d) As **E** (in other rivalries, not these), the same as (a): the same answer. `real-use`; `automated`: `22.28 access › nights, rules, notes and breaks are only for the two players`. `live-safe` ((a) look only and (b), as live QA C and signed out, on RL2).

**22.29** N27, offline. On A's phone (375 × 812), after checking `navigator.onLine` is true (as 14.4), set the network off and in turn: change R10's house rules and save; add a note to R13's Y3 and save; set Y4's who broke to A and save. Expected each time: a plain **"not saved"** message (record the words), the **earlier value** on screen (the house rules and "Changed by" as before, no note, Y4's breaker B), nothing shown as saved; with the network back and a refresh, the earlier values are still there; B's refreshed phone never shows the unsaved value. Then try again with the network on: saved once. Put each back. `real-use`; `automated`: `22.29 failures › offline rules, note and break show not saved and keep the earlier value`. `live-safe` (on RL2: nothing is saved while offline).

**22.30** N27, a server error and no answer (failure path). The same three saves fail with a **500** (Playwright route) and, separately, get **no answer**. Expected: as 22.29, never "saved", no spinner forever, and the message doesn't blame the connection for a server error (O13 applies). Remove the route: try again saves once. `real-use`; `automated`: `22.30 failures › server error and time-out keep the earlier value`.

**22.31** N28, real phones and a laptop. A person, on a **real iPhone (Safari)** and a **real Android phone (Chrome)**, signed in to RL2 (live) or the test copy: opens the score page, scrolls through nights, streaks, Last 10, badges, rounds, house rules and the break figures; logs a game with one tap; opens its details and sets who broke and a note; saves house rules. Expected: all usable; nothing under the phone's toolbar; no sideways scrolling. The laptop browser is the 1920 × 1080 Chromium run of 22.1 to 22.30. `by a person` (open point O3, as 16.3 and 20.17); QA's Chromium run with phone emulation (`hasTouch`, `isMobile`, 375 × 812) is supporting evidence only.

**22.32** N28, 375 px. At **375 × 812** (and 320 × 568 as I17), on R8, R10, R12 (seven badges) and R13 with the long values (a 60-character pub on a night, a 280-character note, the 500-character rules with an 80-character word): on each new section and the details, `document.documentElement.scrollWidth` ≤ the window width and no element's box goes past the right edge; nothing cut off. axe (as in Markers) on each new section and state (nights, a drawn night, Pub not recorded, streaks, Last 10, badges and the short line, rounds on and off, house rules empty, set and at 500, who broke and break-and-dish, notes and "edited by", the not-saved messages), at 375 and 1920: no critical or serious items. Tab through each: every control reachable, focus visible, Enter and Space work; tap targets at least 44 × 44, text at least 15 px (I17); red and yellow only as round marks (I8). `real-use`.

**22.33** N28, the mockups and direction B's design rules. Once Kasper has approved the outcome 2 mockups (open point O20): every new screen and state brought to the same state with the test data, screenshot at 375 × 812 and 1920 × 1080, side by side with each approved picture, and every word on them word for word (as 18.2 and 18.3). The same blocks in the same order and the same words (our names and numbers in place of the sample ones); a block missing, added or moved is a finding. Against direction B's design rules and tokens file (as 21.24): no raw colours or sizes in the files the branch adds or changes outside the tokens file. Screenshots `<CODE>-step-22.33-<screen>-<state>-<desktop|phone>-<pass|fail>.png`. `real-use`; `automated` (the tokens grep).

**22.34** Scope (the pitch's no-gos). On the test copy and the diff: no result picture, read-only link, table photo or spreadsheet download (outcome 3); no "race to N" or best-of; no "paid" or settle button, money amount or drinks bill on rounds; no "both must agree" step on reset or delete; no times of day on games, ratings, leagues, public profiles, maps or anything paid; no usage count. Any of these is a scope finding. `real-use`; `automated` (grep of the diff).

**22.35** Every page and call. Across the PST-2 run: no 5xx in the browser network log or the test copy's server log; no page in an error state except the deliberate not-found, no-access and not-saved ones; visible text plain and correctly encoded (names, pubs, notes, rules; no `?` in place of a dash or emoji). The PR's Environment section lists every database change, setting and outside service, and each is on the test copy. Clean-up at the end: R8 to R14 deleted through the app (Delete rivalry, Undo left to go); R1 to R7 untouched. `real-use`.

**22.36** The repository. Step 0.2 on `origin/main` and the branch (install from the lockfile without install scripts, type-check, lint, every test suite with `--maxWorkers=2`): counts compared, nothing new failing. Every migration the branch adds only adds (as 21.25 (a)). `docs/test-scripts/PST-2.md` on the branch contains this PST-2 section matching this document. Every step marked `automated` in 22.1 to 22.33 has a test whose name **starts with its step number** (as named here, or the completion report maps it), present, not skipped, running and asserting what the step says. Every workflow in `.github/workflows/` would pass; `CLAUDE.md`, `AGENTS.md` and `README.md` followed. `automated`.

**22.37** Live (after the merge, in the live check). Prove the live site runs the merge commit. First 22.26 (b) on RL2, before touching it. Then the live-safe parts of 22.1, 22.3, 22.6, 22.8 (b), 22.9, 22.11 to 22.13, 22.16 to 22.18, 22.20, 22.22, 22.23, 22.27 to 22.29 on **RL2**, and 22.10 and 22.21 on **RL3** (A only), in that order; 22.25's live-safe earlier steps on RL2. Reset, delete, typed scores and house rules only on RL2 and RL3. Finally A deletes RL2 and RL3 for good and lets Undo go; A's, B's and C's "Your rivalries" are as at the start of the readiness run. No account is created. `live-safe`.

### Coverage, PST-2

| Check | Steps |
|---|---|
| N1 two nights on one date, scores and winners, newest date on top | 22.1 |
| N2 drawn night; tally matches the tester's count over 4+ nights | 22.2 |
| N3 "Pub not recorded" night; adding a pub moves the game | 22.3 |
| N4 date change, winner change, delete removes the night, Undo | 22.4 |
| N5 a night per game type | 22.5 |
| N6 current and longest streaks | 22.6 |
| N7 re-ordering by date re-counts streaks | 22.7 |
| N8 Last 10: ten newest, four of four, each player's side | 22.8 |
| N9 typed points: new sections count logged games and say so | 22.9 |
| N10 reset empties the new sections, keeps house rules; Undo exact | 22.10 |
| N11 rounds: default rule, A 2 B 3 across both types | 22.11 |
| N12 rounds per night, no draw; off hides; on loses nothing | 22.12 |
| N13 badges with date for both; logger's short line; 5, 10 in a row; 10 to 100 wins | 22.13, 22.14 |
| N14 badge goes with the games; Undo; typed 100–0 earns none | 22.15, 22.7 (c) |
| N15 no house rules yet; set, seen by both, "Changed by" | 22.16 |
| N16 rules box stops at 500 and says so; line breaks, apostrophe, emoji | 22.17 |
| N17 one tap still; who broke and break-and-dish optional; rule; "Not recorded" | 22.18, 22.0 (b) |
| N18 break figures per player, plus "Not recorded" | 22.19 |
| N19 note 280, both see it in games and Last 10, edited by, limit, characters | 22.20 |
| N20 reset shows 0–0 with the bar, old score never back, 5 times | 22.21 |
| N21 typed score Undo within 1 s, 5 times | 22.22 |
| N22 type switch Undo within 1 s, 5 times | 22.23 |
| N23 focus stays when the bar closes; nothing unexpected announced | 22.24 |
| N24 outcome 1's script still passes; existing scores unchanged | 22.25, 22.26, 22.0 (a) |
| N25 the rival's refresh shows it within 5 s | 22.27 |
| N26 third player and signed out see none of it | 22.28 |
| N27 offline: "not saved", earlier value stays | 22.29, 22.30 |
| N28 iPhone, Android, laptop; 375 px; mockups and direction B rules | 22.31, 22.32, 22.33 |

Also: scope 22.34; every page and call 22.35; repository 22.36; live 22.37.

Live-safe, PST-2 (on RL2 and RL3 only, 22.37): 22.1, 22.3, 22.6, 22.8 (b), 22.9, 22.10 (RL3), 22.11, 22.12, 22.13, 22.16, 22.17, 22.18, 22.20, 22.21 (RL3), 22.22, 22.23, 22.26 (b), 22.27, 22.28 ((a) look only, (b)), 22.29, 22.37.

**What isn't something a user does and sees:** N24's second half, "every existing rivalry's score is the same after the release", can be seen by QA only for the test copy's rivalries and QA's own live rivalry RL2 (22.26); real players' live rivalries are not QA's to open. N23's "a screen reader announces nothing unexpected" is checked from what the page puts in live regions and where focus goes (22.24), not with a real screen reader (open point O25). N28's mockup match waits for Kasper's approval of the mockups (O20). The Delivery Manager accepted the N23 and N24 readings on 23 Dec 2026 (revision 7). The pitch's wording stays as it is, and the outcome report says plainly what wasn't verified: real players' live rivalries, and a real screen reader. Every other check is tested through the interface.
