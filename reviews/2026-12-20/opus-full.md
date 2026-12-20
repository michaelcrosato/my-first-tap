# Claude Opus 5.5: full review of First Tap

First Tap's statistics are right. In my end-to-end run through 52in1's own code, the live test counted every made-up visitor in the version it was dealt, so it can give an answer. Fix two things before the read: the test can't see version B visitors who open the race again and get A, and it doesn't read the 10-second cap by version, so a "no clear difference" or a win could be misread. The script for other sites isn't ready to trust yet. It loses control signals sent while the tab is hidden, and on many real sites it counts nobody as new.

## Findings

### 1. Version B visitors who open the race a second time get version A, and the test never counts it

- **Weight:** high
- **Where:** `52in1/assets/js/ui/tap-player.js:14` (the rain start is given only before the visit's first `joined`) and `:27` (`missed-arm` is checked only on that first open). Read by `adapters/52in1/live.mjs:166` and `src/compare.js:92-105`.
- **What happens:** B is given only on the first open of the race in a visit. A visitor dealt B who reloads while the race loads, or goes Back and presses Play again, gets the dry menu race (A). These visitors are still counted as delivered B, and their play in A is scored as B. The "Different version opened" count stays at 0. The switch only goes from B to A, so it pulls B's share toward A and hides by how much. A real gain can end as "no clear difference", and the owner can't see why.
- **Checked by:** An end-to-end run on 127.0.0.1. 52in1's own `lp.js`, `consent.js`, `tap-path.js`, `first-tap.js`, `tap-player.js` and `active-play.js` ran in Chromium. I added a stand-in landing page carrying the Worker's version attributes, a hub page that calls tap-player the way `player.js` does for this game, and a made-up game that sends the companion's messages. The real `/api/first-tap` handler wrote to the in-memory D1 from `scripts/lib/fake-cloudflare.mjs`, and `freeze()` from `live.mjs` read it. Of 12 visitors, 3 were dealt B, waited 2.5 s on B's loading screen, went Back and pressed Play again. All 3 got A (no `first-race=rain`) and played 20 s. `freeze()` returned `delivery {"unassigned":0,"missedArm":0}` and counted their 15 s under B (B: 7 of 7). In an earlier run, a B visitor who reloaded also got A, with no missed-arm row. A visitors who opened again stayed in A. Apart from this, every count by version matched the scripted visits exactly.
- **Change:** In `followRace`, compare the version offered with the arm on every open of the race in a visit that has an arm. Drop the first-open condition from the missed-arm check; `countStage` already counts it only once. Show these crossovers by version beside the verdict. Whether a second open in the same visit should get B again is a choice for the next test, because this test's rule is fixed.

### 2. The script for other sites forgets control and loading that happen while the tab is hidden

- **Weight:** high
- **Where:** `first-tap.js:66` (`stage`), `:220` (`control`) and `:229` (`end`). Each returns early through `live()` at `:52`, which needs the page in view.
- **What happens:** `firstTap.loaded()`, `firstTap.control()` and `firstTap.end()` do nothing while the page is out of view. Say a game finishes loading and hands over control while the visitor is in another app. That is common on a phone during a slow load, and it is what a game does when it starts straight in play, as the plan recommends. Loaded and control are never recorded. When the visitor comes back and plays, the clock still has no control. The visit reads loaded false, control false, active false and 0 seconds, so the report counts a real player as having missed 15 s. The main share drops most for slow games, the ones First Tap is meant to help.
- **Checked by:** I wrote a two-page game that calls `loaded()` and `control()` 3 s after its page opens, and served it on the example server's origin. In Chromium, Firefox and WebKit, a visitor hidden from 1 s to 5 s who then tapped 20 times, a second apart, gave `{"loaded":false,"control":false,"active":false}` with no seconds. The same game kept in view gave `{"loaded":3,"control":3,"active":5.1,"seconds":19.6}`.
- **Change:** Let `stage()`, `control()` and `end()` record even while the page is hidden; keep the `enabled()` check. The clock already stops time for a hidden page through its own hide and show events. Add this case to `test/browser/creator.mjs`.

### 3. The test read can't show whether the 10-second cap made the difference

- **Weight:** medium
- **Where:** `adapters/52in1/live.mjs:208-211`. The outcome query reads `s5`, `s15` and `s60`, but not `u5`, `u15`, `u60` or `active`. Promised at `PLAN.md:130`.
- **What happens:** The plan says the report shows how many players the cap held back, "so a bad rule shows". 52in1 already sends `u5`, `u15` and `u60` with the arm. The frozen read never asks for them, and the ordinary live report adds both versions together. B changes how a driver steers (rain, the cockpit, a pit call), so it can change how often people touch the screen. The cap gives more credit to frequent touches. If B wins or loses through how often people touch rather than how long they play, nobody reading the result can tell.
- **Checked by:** I read the query. In my end-to-end run, D1 held `u15` by version (A 7, B 5), and `freeze()` didn't read it.
- **Change:** Add `active`, `u5`, `u15` and `u60` to the outcome query in `freeze()`, and show the number held back for each version beside the verdict. This changes neither the size nor the rule.

### 4. A finger or key held down from before a countdown never counts

- **Weight:** medium
- **Where:** `src/clock.js:33-36` and `:54-57`. The same code is in 52in1's `assets/js/ui/active-clock.js`. The rule is at `PLAN.md:119`.
- **What happens:** The plan says "A finger or key already down counts from the moment control comes." But the clock forgets every held input on loading, menu, introduction, countdown and pause. Take a throttle held from 0.5 s before the countdown signal through 20 s of control: it gives 0 s and no active play. The same hold, started 0.5 s after the signal, gives 20 s. A gamepad hold survives because `first-tap.js` reads the buttons again every frame; a key or touch hold doesn't.
- **Checked by:** I ran `src/clock.js` in node. The timeline loading 0, down 500, countdown 1000, control 4000, up 24000 gave `{"seconds":0,"active":false}`. With down at 1500 it gave `{"seconds":20,"marks":[5,15]}`. In Chromium, Firefox and WebKit, a key held through `firstTap.pause()` into `firstTap.control()` for 20 s gave control 3 and active false.
- **Change:** On loading, menu, introduction, countdown and pause, turn control off and end the gap, but keep the set of held inputs. Clear it only on up, hide, lost, end and a new game. Add the first timeline above to `test/vectors/clock.json`, so 52in1's copy has to pass it too.

### 5. On a site that stores anything before First Tap starts, every visitor counts as returning

- **Weight:** medium
- **Where:** `first-tap.js:18-24` (`fresh`). The guide's note is in `docs/start.md`, *What you keep*.
- **What happens:** A visit counts as new only if `localStorage` and `sessionStorage` are both empty. The guide says to start First Tap once permission is granted. Most consent banners store that choice, and many sites store a theme or an analytics key on the first page. Then every first-time visitor is recorded as returning. The main share has no visitors, and its first card says "Unknown, 0 of 0 known". The guide says that existing storage "looks returning", but not that this empties the main measure.
- **Checked by:** On a fresh profile, a page of mine stored a consent flag in `localStorage` and then called `firstTap.start()`. In all three browsers the visit had `"new": false`. A report made only from returning visits shows Unknown on every card.
- **Change:** Let `start()` take the names of the site's own keys to ignore, such as its consent key, and use that option in the guide's example. Also have `report` say so when there are measured visits but none of them is new.

### 6. When a site asks permission first, "Page seen" and "Play within 5s" are timed from the permission, not from the page

- **Weight:** medium
- **Where:** `first-tap.js:143-147` (arrived and seen are set when `start()` runs) and `:184` (found).
- **What happens:** When `start()` waits for a consent click, as the guide says it should, "Page seen" becomes the time it took to consent. "Play within 5s" then counts from the consent. The report shows both as if they were timed from the page. A visitor who pressed Play 7 s after the page appeared, and 3 s after consenting, is counted as finding Play within 5 s.
- **Checked by:** On my page, consent was pressed at 4 s and Play at 7 s. All three browsers gave `{"arrived":4.1,"play":7.1,"found":true}`.
- **Change:** If `start()` runs after the page has already been in view, record arrived as `true` (seen, time unknown) and leave found unknown, as the plan does for anything unknown.

### 7. One lost request stops the return follow-up for good

- **Weight:** medium
- **Where:** `adapters/52in1/follow-up.mjs:108-114`. 52in1's `assets/js/first-tap.js` sends `returned`, `back5`, `back15` and `back60` as four separate requests, with no retry.
- **What happens:** The follow-up checks every day and version, and refuses if any group of returns comes out below zero or above its size. Say one `returned` request is lost while `back15` arrives. That day fails, and the whole read fails with "Return counters disagree". Once the counts are final, there is no way round it. Coming back decides nothing, but this is the only read of returns by version.
- **Checked by:** I ran `freeze()` and `followUp()` on a made-up day with 200 visitors and 2 returns per version. With nothing lost it gave "Too few to tell". With 1 of the 16 return requests lost it gave "Return counters disagree on 2025-01-01". I also simulated 13 days at made-up rates (185 visitors per version a day, 6% coming back). The follow-up refused in 4.5%, 9.8% and 15.8% of runs when 0.2%, 0.5% and 1% of requests were lost.
- **Change:** When a day's return groups don't add up, count that day and version as unknown, and say how many days that affected. Refuse only when the totals over all days are impossible.

### 8. A gamepad nobody touches can count as minutes of play

- **Weight:** medium
- **Where:** `first-tap.js:117`.
- **What happens:** Any gamepad axis further than 0.25 from zero counts as held. Gamepads without the standard mapping can rest far from zero, such as a hat switch at about 1.29 or a trigger at −1. With such a pad plugged in, the clock runs from control to the end of the visit while nobody touches anything. The plan says a stick counts when it is "pushed past its rest".
- **Checked by:** I mocked a pad with mapping `""`, axes resting at −1 and 1.2857, and no buttons pressed. After 70 s with no input on my one-page game, the visit read `{"active":0,"seconds":69.9}` in Chromium, Firefox and WebKit.
- **Change:** Only count axes 0 to 3 of pads with mapping `"standard"`. Or remember each axis's value when the pad is first seen, and count only movement away from it.

### 9. The dashboard tells teammates to tap the prediction markers, but tapping does nothing

- **Weight:** low
- **Where:** `dashboard/app.js:195`. The markers are made at `src/prediction-report.js:114`. Pictures: `phone-18-dashboard-predictions-1.png`, `desktop-17-dashboard-predictions-1.png`.
- **What happens:** The Predictions page says "Tap the markers to inspect their guesses." The markers are plain labels on a page with no script, so tapping one changes nothing. The numbered list beside the picture is the only way to read a guess.
- **Checked by:** In Playwright at 390 × 844, I tapped a marker: the page didn't change and it has no scripts.
- **Change:** Use words like "Match each numbered marker with the list beside the picture."

### 10. On a phone, the "Saved" message appears off the screen

- **Weight:** low
- **Where:** `dashboard/feedback.js:61` and `:174`. Pictures: `phone-25-dashboard-feedback-saved-1.png` and `-2.png`.
- **What happens:** "Save feedback" sits at the bottom of a long form. After a save, "Saved in this browser." is written at the top of the page, 344 px above the screen, while the form clears. A teammate sees no confirmation where they pressed.
- **Checked by:** In Playwright at 390 × 844, the top of the message box was at −344 px after Save.
- **Change:** Scroll the message into view after a save, or show it beside the button.

### 11. The team browser check fails in Firefox, so "three browsers" isn't shown for the dashboard

- **Weight:** low
- **Where:** `test/browser/team.mjs:64-67`, and the ledger row for step 9 in `PLAN.md`.
- **What happens:** `npm run test:team` stops at the practice scorer in Firefox. After the practice tab closes, `fill()` leaves the code box empty, and the scorer says "Check the complete code…". Then `checks.mjs` stops, so the checks after it never run in that command. Clicking into the box and pasting works, so a person isn't affected.
- **Checked by:** In `npm run test:team`, Chromium passed and the Firefox assertion failed. After the tab switch, `fill()` left 0 characters in Firefox and 13 in Chromium; clicking and pasting gave 13 in both. Run one by one, the other five browser checks pass in all three browsers.
- **Change:** In `team.mjs`, click the box before filling it, or use `keyboard.insertText`. Let `checks.mjs` run every check and then list all failures.

### 12. A volunteer code that a mail app wrapped, or that comes inside a message, is refused

- **Weight:** low
- **Where:** `src/volunteer.js:123` (only trims the ends) and `src/volunteer-score.js:47`.
- **What happens:** Some codes have a line break every 76 characters, or arrive with a greeting around them. These fail with "Check the complete volunteer code, study version, date and consent." The owner has to clean each one by hand, and the message doesn't say why it failed.
- **Checked by:** I made a code on a generated volunteer page. It was accepted as it was, and refused when wrapped at 76 characters or pasted with a line of text around it.
- **Change:** Remove whitespace and take the first `FT1.` code in the text before decoding it.

### 13. `report` says "No visits yet" for a JSON file of visits, or for any file it doesn't understand

- **Weight:** low
- **Where:** `bin/first-tap.mjs:41-47`.
- **What happens:** Only files ending in `.jsonl` are read as visits. A `.json` file holding a list of visits gives a report saying "No visits yet", and so does any object without `kind`. Both exit with 0. The dashboard's Open file reads that same list correctly. A `.ndjson` file, or one that starts with a byte-order mark, gives "Check the JSON in the input file." A creator can believe there were no visits.
- **Checked by:** I saved the 13 made-up visits as a JSON list: "Saved", with a report saying "No visits yet". Saved as `.ndjson`, they gave "Check the JSON in the input file."
- **Change:** Read a list as visits, as the dashboard does. Accept `.ndjson` and a byte-order mark. Refuse a file that has neither counts nor tables.

### 14. Marks count as missed when active play has no seconds

- **Weight:** low
- **Where:** `src/counts.js:51`.
- **What happens:** If a visit says active play started but gives no seconds, it gets 5, 15 and 60 seconds as "not reached". The guide says a missing field is unknown. This counts the player as 0 s instead. It only affects creators who bring their own visit lines.
- **Checked by:** `countVisits` on three such visits and one with 20 s: 15 seconds reached 1, missed 3, unknown 0.
- **Change:** When active play is reached but seconds is missing, count the marks as unknown.

### 15. On a one-page game whose play area appears after Play, visitors who leave count as unknown

- **Weight:** low
- **Where:** `first-tap.js:185-189` and `:221-224`.
- **What happens:** The script takes `instrumented` from the options only if `[data-game]` already exists when Play is clicked. Some one-page games add their play area after Play. On those, visitors who leave during loading are counted as unknown instead of missed, and the share is marked unreliable.
- **Checked by:** On my page, `[data-game]` appeared 100 ms after Play and the visitor left at 2 s. The visit had no loaded, control or active fields.
- **Change:** Take `instrumented` from the options at the Play click, even if the play area isn't there yet.

### 16. The interval for a difference is written twice

- **Weight:** low
- **Where:** `src/compare.js:20` (`difference`) and `adapters/52in1/follow-up.mjs:30` (`contrast`).
- **What happens:** The same Newcombe interval is coded in two places, so a fix to one can miss the other.
- **Checked by:** read only. Both match my own calculation today.
- **Change:** Export one function from `src/compare.js` and use it in the follow-up.

## Checked and fine

- `npm test`: 81 of 81 pass. 52in1's `node --test scripts/first-tap.test.mjs`: 7 of 7 pass.
- Wilson intervals, Newcombe differences and the exact split test match my own Python calculation within 5e-16, on 400, 400 and 300 random cases. `size` gives all 15 numbers in the plan's table.
- The commands in the README and `docs/measures.md` give what they say: 2 of 9 known, 1 unknown, 20%–30%, 2,402 visits per version, and "keep it" for the guide's example row.
- `src/clock.js` and 52in1's `active-clock.js` are the same file, and all 13 timelines pass. Step 1's *Done when* items all hold.
- In 40 made-up visits through 52in1's own landing, consent, way-in, tap-player, active-play and `/api/first-tap` code:
  - arms went only to new, eligible visitors;
  - enrollment and Play were counted together;
  - Plays, joins, loads, control, active play, 5 s and 15 s by version matched the scripted visits;
  - `freeze()` read once and `compare()` gave a verdict.
- Volunteer page: at 8 screen sizes, including landscape phones, every tap landed within 4 picture pixels of where I tapped, in Chromium, Firefox and WebKit. It stores nothing and makes no requests, and "Stop & clear" empties everything. This meets step 7's *Done when* for the page.
- The published `docs/try/index.html` is exactly `volunteer/page.html`, `style.css` and `run.js`, plus the study data. It holds no targets or predictions.
- `add` takes each code once and refuses practice codes and expired codes. Volunteers' words are escaped in the private report.
- Reports escape every text. The dashboard shows imported files in a sandboxed frame without scripts. The promise and prediction pages run under strict content policies.
- A file of 300,000 visits gave a report in 0.7 s.
- `docs/start.md` alone was enough to connect a two-page game of my own, with consent kept in a cookie, and get a correct first report.
- `predict --paste`, `predictions` and `test` work on a made-up study. Paste mode copies only neutral file names into a temporary folder and deletes them.
- The feedback, dashboard game, split test, creator and volunteer browser checks pass in all three browsers.
- `size --out` and `compare --out` refuse to overwrite. `live.mjs --read` refuses a second read.
- Workflows: tests run read-only on pull requests. Pages publishes only the files the build lists.

## Not checked

- `lab` and `lab --rain`: they need 52in1's dev server and the game file, which aren't in the folder.
- `predict` with Claude or Codex: no outside services were allowed.
- `baseline.mjs`, `live.mjs` and `follow-up.mjs` on real counts: the private numbers and `test.json` aren't here.
- The game and 52in1's game companion: neither is in the folder. 52in1's `active-play.js:84` ignores a control message that arrives while the hub is hidden. B's countdown starts by itself after loading, so B is more exposed. Run `lab --rain`, hide the tab during loading, come back after the countdown and steer. If 15 s never arrives, B is undercounted.
- From the same gap: whether B's pit stop sends a pause, and whether both first races last past 60 s of play.
- The *Done when* items for steps 3, 4, 5 and 8 that need live counts, phones or the private review.
- Real phones and in-app browsers: I only used Playwright's engines.
- The live site and GitHub Pages: I opened neither.
