# Claude Fable 5.2: audit of First Tap

First Tap is mostly ready: its counting, its promises to visitors and volunteers, its walls and its reading commands held up when I ran them on made-up visits and through 52in1's own counting code. Before the live test is read, compare the two versions' unknown counts by hand: `compare` says keep or drop when one version has only lost more of its signals, and the clock treats a finger held through a countdown by the order of two signals. For other creators, fix first how the script decides a visit is new: a site that keeps a visitor's yes in web storage gets a report with no new visitors.

## Claims

Every number below comes from my own simulations or made-up visits. None is a visitor's. I ran on Node 24.22 with Playwright 1.66.0 (Chromium, Firefox, WebKit). "My stand-in" means: 52in1's landing page and its own scripts served from 127.0.0.1, its own API handler writing to its test database, a hub page of mine that calls the same two functions in the same order as the player, and a game of mine that only relays the signals I tell it to.

| Claim | Where it is made | Holds? | How I know |
| --- | --- | --- | --- |
| Step 1: the example report shows the main share, every stage as reached, missed and unknown, the marks after play starts, the waits, and automated runs apart | PLAN.md step 1 | Holds | Ran `report --example` and read the page: 2 of 9 known reached 15 s, 1 unknown, a separate Automated runs part. |
| Step 1: the clock timelines cover the fifteen named cases | PLAN.md step 1 | Holds | Found each case among the 13 timelines in `test/vectors/clock.json`. |
| Step 1: `compare` gives every verdict | PLAN.md step 1 | Holds | All five came out of my runs: too early, uneven split, keep, drop (by 15 s and by 60 s), no clear difference. |
| Step 1: adding two kinds of evidence fails with a plain message | PLAN.md step 1, CLAUDE.md | Holds | A visits file with a volunteers line, an automated line or a line with no kind: "Keep players, automated runs, predictions and volunteers apart…". A test file marked volunteers: "Only players count in a split test." |
| Step 1: `size` agrees with the table | PLAN.md step 1 | Holds | 15 of 15 cells. |
| Step 1: 52in1's clock passes the same timelines | PLAN.md steps 1 and 3 | Holds | The two clock files are byte for byte the same. 13 of 13 pass on 52in1's copy. |
| Step 2: one command makes the private report | PLAN.md step 2 | Can't check | Needs the owner's read access. |
| Step 2: the same rows give the same counts as 52in1's own functions | PLAN.md step 2 | Holds | The adapter calls 52in1's own two functions. Its test ran here against the copies. |
| Step 2: stages 52in1 can't see yet say unknown | PLAN.md step 2 | Holds | Said in the note of the first table. The baseline has no stage rows. |
| Step 3: it is live, real counts come in, the private report shows the whole path | PLAN.md step 3, ledger | Can't check | No live access and no private files. |
| Step 3: the game opens as fast as before | PLAN.md step 3 | Can't check | The load-time script and its numbers are not in the folder. |
| Step 3: 52in1's tests pass | PLAN.md step 3 | Holds | The one test file supplied passes 7 of 7. The rest of 52in1's tests are not in the folder. |
| Step 3: the game sends a pause and resume signal | PLAN.md step 3 | Can't check | The game and its companion script are not in the folder. |
| Step 4: `lab` opens the path cold as a phone, times and pictures each stage, fails when a stage is missing, uses local copies only | PLAN.md step 4, docs/lab.md | Holds | Ran it on a small landing page and framed game of my own: two full runs to 60 s with a table and pictures. It refused example.com, stopped at "did not select its phone path" and stopped at a missing menu. |
| Step 4: it says what fills the wait on 52in1's busiest path and repeat runs agree | PLAN.md step 4 | Can't check | Needs 52in1's local server and the game. |
| Step 5: every ad, post and other way in has a verdict for each hand-over | PLAN.md step 5 | Can't check | Private. The public dashboard shows one path with five verdicts. |
| Step 5: one command does it again | PLAN.md step 5, docs/promise.md | Holds | Built a made-up review, marked a break in the browser, exported, rebuilt. |
| Step 6: the busiest path's screens have predictions | PLAN.md step 6 | Holds | Six pictures, two models. All twelve answers pass the repository's own check. |
| Step 6: a planted answer outside the folder can't be read by any model used | PLAN.md step 6, docs/predict.md | Can't check | The real model tools were not run. With a stand-in for the tool, `predict` stops before any picture when the answer is read, and when no refused read is recorded. |
| Step 6: a task that uses the button's words gets a warning | PLAN.md step 6 | Holds | Task "…begin the puzzle…" with a button "Begin": the warning printed. |
| Step 6: an answer that can't be read or doesn't add up is asked for once more, then unknown | PLAN.md step 6 | Holds | Stand-in answering 130 in 100: two asks per picture, then "unknown after two attempts". |
| Step 7: a scripted volunteer finishes at phone size in three browsers | PLAN.md step 7 | Holds | The repository's check and my own run on a made-up study. |
| Step 7: nothing is kept before they agree or after they stop | PLAN.md step 7 | Holds | Storage, cookies, databases and caches empty before agreeing, after Stop and after Clear, in three browsers. No request but the page. |
| Step 7: the report shows taps beside predictions and how often each model was right | PLAN.md step 7 | Holds | `add` with a made-up code and a stand-in prediction: both tables filled, the tap inside the target scored right. |
| Step 7: a page for the busiest path is ready with a short invitation | PLAN.md step 7 | Holds | `docs/try/index.html` is exactly the `volunteer/` templates plus its study. The invitation is in docs/volunteer.md. |
| Step 8: both versions are live and checked, counts arrive for each | PLAN.md step 8, ledger | Can't check | No live access. |
| Step 8: *Waiting* has the date and the command | PLAN.md step 8 | Holds | Both are there. |
| Step 9: a scripted visitor gives exactly the expected visit in six cases | PLAN.md step 9 | Holds | `test/browser/creator.mjs --all` passes in three browsers. I read what it expects. |
| Step 9: the script keeps no id, position, key or text | PLAN.md step 9, docs/start.md | Holds | Held a key, clicked, opened the page with an address in the query and a cookie set. None of them was in storage or in the send. |
| Step 9: with only the README and the guide, a first report from the example game | PLAN.md step 9 | Holds | Did the guide's steps as written: 17 s of taps on one tile, the download, `report`. |
| Step 9: the team checks pass in three browsers | PLAN.md ledger row 9, docs/team.md | Doesn't hold | Finding 7. |
| A share comes with Wilson's 95% interval, the visits behind it and the unknowns | PLAN.md *Numbers* | Holds | 2 of 9 gives 6.3% to 54.7%, as by hand. For shares from 2% to 98%, exact coverage averages 95.0% to 95.6%. Its lowest is 89% to 92% at 40 visits or fewer and 94.6% at 2,402. |
| The possible range, and "not reliable" over one in five unknown | PLAN.md *Numbers* | Holds | 2 unknown in 10 is still reliable, 3 is not. The range is reached ÷ all to reached plus unknown ÷ all. |
| The difference has Newcombe's 95% interval | docs/measures.md | Holds | Worked the guide's example by hand. In 40,000 simulated tests per setting it covers the true difference 95.0% to 95.1% of the time. |
| "A 1 in 20 chance of a false result" | PLAN.md step 1, docs/measures.md | Doesn't hold | Finding 8. |
| `size` finds a real change 4 times in 5 | PLAN.md step 1 | Holds | 79.2% to 81.5% across the 15 cells for the 15-second interval, 78.1% to 80.3% with the 60-second check. Only for the right share: finding 4. |
| No verdict when the split is rarer than once in a thousand | PLAN.md *The verdict* | Holds | Matches exact arithmetic to 15 digits. At 4,804 visitors it starts at 2,287 against 2,517. Under a fair coin it fired in 0.04% to 0.13% of simulated tests. |
| Read once, on the first whole day both versions are full | PLAN.md *The verdict* | Holds | `compare` stops at that day and `--read` refuses a second file. Reading there leaves "keep" at 2.4% to 2.7% when nothing changed. |
| An unknown counts as not reached, in both versions alike | PLAN.md *The verdict* | Holds | It does. Finding 1 shows where that gives a wrong verdict. |
| A finger or key already down counts from the moment control comes | PLAN.md *The clock* | Doesn't hold | Finding 3. |
| The clock's other rules: stops, the 10-second cap, nothing after the last input, holds, marks as passed, two games | PLAN.md *The clock* | Holds | 14 of my 17 new timelines agree: gaps of 9, 10 and 30 s, hold then tap, auto-repeat, hidden page, two games, a game that ends, a lost touch. |
| A game made to end before a mark is judged by finishes and replays | PLAN.md *The clock*, docs/start.md | Doesn't hold | Finding 6. |
| On 52in1, finding Play means within five seconds of the page being seen | PLAN.md *Stages*, decision 20 | Holds | 52in1's own test, and the counter came with Play in my stand-in. |
| In the script, times run from the page request and finding Play means within five seconds of arriving | PLAN.md *Who is counted*, docs/measures.md | Doesn't hold | Finding 5. |
| On 52in1, new means the browser holds nothing of the site's from before | PLAN.md *Who is counted* | Holds | A browser carrying one of the site's cookies was not dealt a version. A fresh one was. The consent keys are left out of the test. |
| In the script, new means the browser holds nothing of the site's from before | docs/start.md | Doesn't hold | Finding 2. |
| Came back is another play 12 hours to 7 days later, counted apart | PLAN.md *Numbers* | Holds | 52in1's own tests for both bounds. The follow-up reads its own counters and leaves the frozen file alone. |
| A stage with no signal shows as unknown, not as missed | PLAN.md *Unknown* | Holds | Example report, and the live counts on made-up rows. |
| What can't be measured is shown as unknown, never as zero | README.md, CLAUDE.md | Doesn't hold | One zero that is really unknown: "Not measured" in a report made from the script's visits. Finding 11. |
| Volunteer: nothing leaves the phone until you send it | volunteer/page.html | Holds | The page's own policy allows no network. No request in three browsers. |
| Volunteer: we keep taps, times, answers and whether you knew the game, no name, nothing about the phone | volunteer/page.html | Holds | Decoded a code: those, the day, the study's name and the publish tick. |
| Volunteer: 90 days at most | volunteer/page.html | Holds | In the importer an answer 89 days old stays and one 90 days old goes, on `add` and on `--refresh`. |
| Volunteer: words are published only if they say so | volunteer/page.html | Can't check | Publishing is done by hand. The tick travels with the code and shows in the private report. |
| Example game: "This browser keeps stages and times. Nothing is sent." and Clear and stop forgets | examples/site/index.html, docs/start.md | Holds | Only the page's own files were requested. Storage was empty after Clear and stop. |
| Dashboard: notes, opened files and pasted codes stay in the browser | README.md, docs/team.md | Holds | The page's policy allows only its own files. The repository's checks see only GETs to the site. |
| Script: with no address nothing is sent; with one, only changes, no cookie, no referrer; stop clears | docs/start.md | Holds | Watched requests and storage in three browsers. |
| 52in1: the page seen is counted with no cookie and nothing about you | 52in1's privacy page | Holds | In three browsers the count left with no cookie and no referrer, also for a visitor who had said no. |
| 52in1: everything else only when measuring is allowed | 52in1's privacy page | Holds | A visitor who had said no sent only the page-seen count. 52in1's own test refuses the rest on the server. |
| 52in1: daily totals by page, game and ad or link, kept for 90 days | 52in1's privacy page | Holds | On its test database the daily job keeps days 0 to 89 and deletes 90 and older. Two more things split the totals: finding 12. |
| 52in1: the play record notes the furthest mark, only where measuring is allowed | 52in1's privacy page | Holds | 52in1's own test. |
| The words in the plan are the words on the pages | PLAN.md *Privacy and consent* | Holds | The volunteer text is identical. The privacy sentences are on 52in1's page word for word. |
| Private numbers are never published | CLAUDE.md, PLAN.md | Holds | No path under `private/` in any of the 14 commits. No visitor number in the documents' history. The Pages build is 28 listed files. |
| A model sees the picture and the task, nothing else | CLAUDE.md, docs/predict.md | Holds | With a stand-in tool its folder held only `picture-1.png` and `picture-2.png`. The question had no target, label, id, title or file name. |
| Practice runs are never counted as real ones | PLAN.md decision 19 | Holds | The importer refused a practice row under either prefix. |
| Previews are never counted in the test | docs/team.md, dashboard *Split test* | Holds | The B preview in three browsers and the A preview in Chromium, through 52in1's own scripts: nothing sent, not even the page-seen count, and the game was not watched. |
| The deal is fair and made once | dashboard *Split test*, PLAN.md step 8 | Holds | A coin at the Play press of a measured first visit. A second press deals nothing. It ignores the landing version (52in1's own test). |
| The same people are counted in both versions | PLAN.md *The verdict* | Holds | The count of people in a version is written in one step with their Play. Every later counter carried the version in my stand-in. |
| Those dealt B get B | PLAN.md step 8 | Holds | 24 of 24 in each of three browsers on my stand-in. |
| A fault in one version cannot pass as a result | Implied by PLAN.md *The verdict* | Doesn't hold | Finding 1. |
| The commands under *Waiting* read the test as the plan says | PLAN.md *Waiting* | Holds | A made-up month posted through 52in1's API: three early reads said "too early" and asked for no outcome, the fourth froze the file, `compare` on it gave the same numbers, the follow-up waited nine days, then read, then refused after 90 days. |
| Both versions are live, both got real visitors, first read about 2027-01-02 | PLAN.md ledger row 8, *Waiting* | Can't check | No live access. |
| The game reports the same things in both versions | Needed for the test to be fair | Can't check | The game and its companion script are not in the folder. |
| README: `report --example` and `size 15 20` | README.md | Holds | Both do what it says: 2 of 9, and 2,402. |
| docs/measures.md: totals, a plan, a comparison | docs/measures.md | Holds | Did each. `--out` refuses to overwrite. |
| docs/predict.md, prediction-report.md, volunteer.md, promise.md | docs/ | Holds | Did each with made-up pictures and a stand-in model tool. |
| `npm test`, `npm start`, `npm run build:pages` | README.md, docs/team.md | Holds | 81 of 81. The dashboard served. The build wrote the study page and the dashboard. |

## Findings

### 1. `compare` says keep or drop when one version has only lost more of its signals

- **Weight:** high
- **Where:** `src/compare.js:20-22` and `:120`, fed by `adapters/52in1/live.mjs:225-228`
- **What happens:** Give both versions the same play: 2,402 visits each, 15% reach 15 seconds. In B, 480 visits never report, say because their game frame sent no ready signal. B then shows 288 of 2,402 and the answer is "drop it", with an interval of −4.93 to −1.07 points. The unknown counts, 0 in A and 480 in B, sit deep inside the answer. Nothing weighs them or warns. Put the loss on A's side and the same play reads "keep it". This is the one read of the live test. The owner would keep or drop the rain start because of a counting fault.
- **Checked by:** From `my-first-tap/`:

  ```sh
  node -e "import('./src/compare.js').then(({compare})=>{const r=compare({kind:'players',target:2402,from:'play',days:[{day:'2026-01-01',a:{total:2402,s5:720,s15:360,s60:120},b:{total:2402,s5:{reached:576,unknown:480},s15:{reached:288,unknown:480},s60:{reached:96,unknown:480}}}]},'2026-01-02');console.log(r.verdict,Object.keys(r).join(','))})"
  ```

  It prints `drop it target,from,through,totals,split,verdict,delivery,main,marks`. In 40,000 simulated tests per row, nothing changed and 2,402 each: B loses 10% of its signals → drop 36%. B loses 20% → drop 87%. A loses 10% → keep 32%. A loses 20% → keep 86%. Both lose 20% or both lose 40% → keep 2.5%, drop 4.4%, the same as with no loss. End to end: a made-up month posted through 52in1's own API handler into its test database, both versions playing alike, a quarter of B's frames sending no ready signal, then read by `freeze`: "drop it", 45 unknown in A and 445 in B. With sound signals the same month reads "no clear difference".
- **Change:** In `compare`, test the two versions' unknown counts at 15 seconds the way the split is tested (`splitProbability(a.unknown, b.unknown) < 0.001`). When it fires, answer "check the signals" in place of a verdict. Show each version's unknown count beside every verdict. I tried the test on the simulation: it fires in 0.02% to 0.05% of tests when both versions lose alike, and in 99.9% when A loses 5% and B 10%. For the test already running, do this by hand on `compare.json` before acting. The fixed rule stays as it is.

### 2. On a site that keeps a visitor's yes in web storage, the script counts every first visit as returning

- **Weight:** high
- **Where:** `first-tap.js:18-22`, and the guide at `docs/start.md:33-40` and `:65`
- **What happens:** The guide says to ask first and call `firstTap.start()` once permission is given. A page saves the yes with `localStorage.setItem` and then starts. `fresh()` finds one item in storage and sets `new: false`. Only new visits enter the path, so the report says "New visits 0" and every share is "Unknown". With an endpoint the only send is `{"kind":"players","delta":{"seen":1,"measured":1,"returning":1}}`. The same happens when anything else on the page wrote to storage first, such as a saved language or game settings. 52in1's own landing code leaves its consent keys out of this test. The script for other sites has no way to. A creator who follows the guide on their own site gets an empty report and no hint why.
- **Checked by:** Served this page with the module on 127.0.0.1 and opened it in fresh Chromium, Firefox and WebKit:

  ```html
  <a data-play href="#">Play</a>
  <script type="module">
    import { firstTap } from '/first-tap.js';
    localStorage.setItem('consent', 'yes');   // the visitor has just said yes
    firstTap.start({ allowed: () => true });
    document.title = String(firstTap.visit().new);
  </script>
  ```

  The title is `false` in all three. Without the `setItem` line it is `true`. The same with `sessionStorage`. With the yes in a cookie it is `true`. `report` on two such visits: "0 of 0 known", "Returning 2", "New visits 0".
- **Change:** In `fresh()`, decide from the script's own flag alone: no `first-tap:seen` means new. Say in the guide that people who came before the script was added look new once. Keep `newVisit` for sites that know better, and show it in the guide's snippet.

### 3. The clock drops a finger held through a countdown or pause, and counts the key that pressed Start

- **Weight:** medium
- **Where:** `src/clock.js:33-36` and `:54-57`. 52in1's `assets/js/ui/active-clock.js` is the same file, and `assets/js/ui/active-play.js` clears its own held flag on the same signals. The rule is in PLAN.md *The clock* and *Stages*.
- **What happens:** The rule: "A finger or key already down counts from the moment control comes." The timeline `countdown 0, down 1000, control 4000, up 10000` gives 6 s, and is in the test file. Put the finger down 100 ms earlier, `down 900, countdown 1000, control 4000, up 10000`, and the clock gives 0 s and no active play. `control 0, down 1000, countdown 3000, control 6000, up 12000` gives 2 s where the rule gives 8. `control 0, down 1000, pause 5000, control 8000, up 20000` gives 4 s where the rule gives 16. The other way round: Enter on a focused Start button is still down when control comes, so a menu key counts as active play, which *Stages* says is not enough. Players who hold a control, as in steering, lose time they played or gain a start they didn't make. In the live test B's countdown starts by itself after loading and A's follows a menu tap, so a thumb already on the screen is treated differently in the two versions. Whether the real game reports a held finger again after its countdown is in files I don't have.
- **Checked by:** From `my-first-tap/`:

  ```sh
  node -e "import('./src/clock.js').then(({createClock})=>{for(const t of [[['countdown',0],['down',1000],['control',4000],['tick',9000],['up',10000]],[['down',900],['countdown',1000],['control',4000],['tick',9000],['up',10000]],[['control',0],['down',1000],['pause',5000],['control',8000],['tick',20000],['up',20000]]]){const c=createClock();let s;for(const e of t)s=c.event(...e);console.log(s.seconds,s.active)}})"
  ```

  It prints `6 true`, `0 false`, `4 true`. Through 52in1's own hub modules on my stand-in, Chromium, 16 s of held steering after control: the active, 5-second and 15-second counters were sent when the finger went down after the countdown signal, and only the control counter when it went down before. The practice game in the built dashboard, keyboard only, Enter on Use local counts, Play and Start puzzle, board untouched: the visit says `active 0.6, seconds 0.1` in Chromium, Firefox and WebKit.
- **Change:** In `clock.js`, for loading, menu, introduction, countdown and pause, reset only the gap (`last = null`) and keep what is held. Keep clearing holds on hide, lost and end. In a scratch copy all 13 timelines in `clock.json` still pass and the three above give 6, 8 and 16 s. Add them to `clock.json`. 52in1's `active-play.js` needs the same change. It changes the count for both versions at once, so make it before the read or after, not during. For the Start key, decide which rule wins and write it in the plan.

### 4. `size` gives its 4 in 5 for one share only, and nothing says which

- **Weight:** medium
- **Where:** `src/stats.js:6-16`, `bin/first-tap.mjs:72-80`, `docs/measures.md:63-71`, README.md *Try the report*
- **What happens:** `compare` judges reached ÷ everyone at the split, with unknowns as not reached. The report's headline is reached ÷ known, from arrival. Size a test from the headline: 15% of known with one visit in five unknown is 12% of everyone, a fifth better is 14.4%, and 2,402 visits each find that 68 times in 100, not 80. It needs 3,122. With two in five unknown it is 55 in 100. The live test's size can't change, but the owner should know which share it was sized from before reading "no clear difference" as "no effect".
- **Checked by:** 40,000 simulated tests per row through `compare`. All 15 cells of the plan's table at their own size, a real change at 15 s and none at 60 s: keep 78.1% to 80.3%. 15% to 18% of known at 2,402 each: 10% unknown → keep 74.6%. 20% → 68.0%. 40% → 54.8%. `size(0.12, 0.2)` is 3,122.
- **Change:** Say in `docs/measures.md`, the README and the line `size` prints: "give the share of everyone at the split who reach 15 seconds, counting unknowns as not reached". For the live test, check which share `private/52in1/first-race.md` used.

### 5. With a consent banner, the script times arrival and "Play within 5s" from the yes

- **Weight:** medium
- **Where:** `first-tap.js:143-147` and `:184`, described in `docs/measures.md:24` and `:30`
- **What happens:** A visitor reads the banner for 7 s, allows, and presses Play 2 s later. The visit says `arrived 7.1, usable 7.1, play 9.1, found true`. The page appeared at about 0.1 s and Play came 9 s after arriving, so by the plan's rule Play was not found within five seconds. The report then shows a 7-second "Page seen" wait that is reading time, not loading time. Every site that asks first gets this, the example game included.
- **Checked by:** A page of mine with the module, Allow pressed at 7 s and Play at 9 s, Chromium: the row above. `countVisits` on it: Page seen time 7.1 s, Play within 5s reached 1 of 1.
- **Change:** When `start()` runs after the page has been in view, record `arrived: true` and `usable: true` with no time. Set `found` from the time since the page was asked for, or leave it unknown. 52in1's own code already counts late permission apart.

### 6. A short game's finishes and replays never reach the report from a visits file

- **Weight:** medium
- **Where:** `src/render.js:66-72`, `bin/first-tap.mjs:34-53`. Promised in PLAN.md *The clock*, `docs/start.md:25` and `docs/team.md:17`.
- **What happens:** The script records `completed` and `replayed`. The report shows them only when the counts carry `shortBefore`, and neither a visits file nor `--details` can set it. A puzzle solved in 4 s shows "New visitors reaching 15s 0%" and no finish or replay rows. The plan says such a game is not judged by that mark, the start guide says to use finishes and replays, and the team guide says to check them. Only hand-written totals can.
- **Checked by:** From `my-first-tap/`:

  ```sh
  printf '%s\n' '{"kind":"players","new":true,"arrived":0.1,"usable":0.1,"action":"play","play":0.5,"found":true,"active":0.9,"seconds":4.2,"uncapped":4.2,"completed":true,"replayed":true}' > /tmp/short.jsonl
  node bin/first-tap.mjs report /tmp/short.jsonl --out /tmp/short.html && grep -c "Completed\|replay" /tmp/short.html
  ```

  It prints `0`. The headline in the page is 0%.
- **Change:** Let `report` take `--short-before 15`, and `shortBefore` in the details file, and pass it into the counts. Pass it for Night Lights in the dashboard.

### 7. The team's browser check stops on Firefox

- **Weight:** medium
- **Where:** `test/browser/team.mjs:65-67`, run by `npm run test:team` (docs/team.md *Run the same checks from the repository*). The ledger's row 9 says "three browsers".
- **What happens:** `npm run test:team` prints the Chromium line, then fails. The scorer says "Check the complete code, consent and date…" where the check expects "Team practice only". After the practice tab closes, the check's `fill` leaves the scorer's box empty in Firefox. So the command the guide gives never reaches "All six browser checks passed". The page itself is fine: the same code scores in Firefox once the box is tapped first.
- **Checked by:** Ran `node test/browser/team.mjs --all` four times on this machine, with the pinned Playwright and its own Firefox. The same failure each time. Cut down to: open the practice tab from the link, close it, `fill` → the box holds 0 of 640 characters. Tap, then `fill` → 640 and "Team practice only". The other five checks pass in all three browsers.
- **Change:** Add `await scorer.locator('#code').tap();` before the `fill` at line 65. In a temporary copy that passes in Chromium, Firefox and WebKit.

### 8. A test where nothing changed ends in keep or drop 6 to 7 times in 100, not 1 in 20

- **Weight:** low
- **Where:** `PLAN.md:212`, `docs/measures.md:71`, `dashboard/split.js:35`. The rule is at `src/compare.js:120`.
- **What happens:** Keep comes out at 2.5%, as it should. Drop has two ways in, 15 seconds and 60 seconds, so it comes out at 3.5% to 4.7%. And a change that truly lifts 15 seconds and leaves 60 seconds flat is dropped 2.3% to 2.7% of the time. The 60-second check is decided. This is its price, and the documents give a lower one.
- **Checked by:** 100,000 simulated tests per setting through `compare`, the same shares in both versions, five settings from 170 to 14,751 visits each: keep 2.30% to 2.54%, drop 3.52% to 4.69%. Drop is lowest when most who reach 15 s also reach 60 s. The dropped real gains are from the runs in finding 4.
- **Change:** Put these numbers in the three places in place of "1 in 20" and "5%". Or judge the 60-second check at a stricter level, for the next test.

### 9. A visitor dealt B who reloads or presses Play again gets A's start, still counts as B, and is not in "Different version opened"

- **Weight:** low
- **Where:** 52in1 `assets/js/ui/tap-player.js`. Both the rain start and the missed-version count apply only to a visit's first opening of the game.
- **What happens:** A visitor dealt B drives 6 s, reloads, gets the original menu start and drives 11 s more. The 15-second mark is counted for B. So some of B's marks can be earned in A, most likely when B's start hung or looked wrong. The delivery table does not show how many.
- **Checked by:** My stand-in, Chromium: rain start before the reload, plain start after it, the 15-second counter sent under B, no missed-version counter.
- **Change:** Nothing while the test runs. Keep it in mind when reading. For the next test, count a second opening in the same visit as its own flag.

### 10. `compare` gives a verdict on counts that carry no kind

- **Weight:** low
- **Where:** `src/compare.js:41-43`
- **What happens:** A test file with no `kind` anywhere is read as players. `report` refuses the same omission. Counts from volunteers or automated runs that lost their label would get a verdict.
- **Checked by:** From `my-first-tap/`:

  ```sh
  node -e "import('./src/compare.js').then(({compare})=>console.log(compare({target:10,from:'play',days:[{day:'2026-01-01',a:{total:20,s5:6,s15:5,s60:1},b:{total:20,s5:9,s15:9,s60:2}}]},'2026-01-02').verdict))"
  ```

  It prints `no clear difference`.
- **Change:** Require `plan.kind === 'players'`. The file that `size --out` writes and the frozen file both carry it.

### 11. "Not measured" prints 0 in a report made from the script's visits

- **Weight:** low
- **Where:** `src/render.js:59`, `src/counts.js:69-71`
- **What happens:** The script writes only visits that allowed measuring. So page views equal measured visits and "Not measured" prints 0. The people who said no were not counted at all. That number is unknown, and the README says what can't be measured is never shown as zero.
- **Checked by:** The report from the start guide's own steps: "Page views 1, Measured 1, Not measured 0".
- **Change:** Print "Unknown" unless a line with `measured: false` or a page-view total was supplied.

### 12. 52in1's privacy sentences leave out two things the totals are split by, and a note the browser keeps

- **Weight:** low
- **Where:** `52in1/privacy-measuring-visits.txt`, the paragraph that starts "On the pages our ads open". The code is 52in1's `cloudflare/migrations/0031_first_tap.sql` and `assets/js/first-tap.js`.
- **What happens:** The page says "daily totals by page, game and the ad or link that brought you". The totals are also split by screen width group and by which version of the page and of the first race the visitor got. And to tell a return, the browser keeps a note in local storage: when the first play began, the day, the page version, the ad's name, the screen group, the race version and the seconds played. It goes at the next play 12 hours or more later, or when measuring is refused. Otherwise it stays. The page names every cookie and not this note.
- **Checked by:** Read only. The counters in my stand-in carried those keys.
- **Change:** With the owner's yes, add "screen width group and which version you were shown" and one sentence on the note. Or drop the note after seven days, when it can no longer count.

### 13. The answer key for the six study pictures is public

- **Weight:** low
- **Where:** `dashboard/study.js:19-26`, built into the dashboard's `review/volunteers.html`
- **What happens:** The public scorer page carries the three target rectangles with their labels (Play, Drive, Steer). The volunteer page does not. A model asked about these pictures later through `--paste`, in a chat that can browse, could find where the right tap is. The built-in adapters turn browsing off, so they are not affected.
- **Checked by:** Built the pages and read the scorer's data: landing, garage and first control each have a labelled rectangle. The volunteer page has none.
- **Change:** Add to `docs/predict.md` under `--paste`: turn web access off. Use new pictures if a prediction on this study must be blind again.

## Checked and fine

- `size`: all 15 cells of the plan's table, and it refuses shares that pass 100%.
- Wilson's interval: right by hand, exact coverage worked out for 8 sizes.
- The difference interval: right by hand, coverage simulated at 6 settings.
- "Keep it" when nothing changed: 2.3% to 2.5% at five sizes, 100,000 tests each.
- Unknowns that are equal in both versions change neither rate.
- Reading on the first full day: keep 2.4% to 2.7% at 100, 400 and 1,500 visits a day. Looking every day with no fixed size would have said keep in 10.5% of tests, so the rule earns its place.
- The uneven split line: exact, and it fired in about 1 simulated test in 1,000.
- The clock: 14 new timelines agree with the rules. 52in1's clock is the same file.
- The deal: one coin at Play, not repeated on a second press, B delivered 24 of 24 times in each of three browsers.
- Who is dealt: a measured first visit with an ordinary press of Play. A browser seen before, and a visitor who said no, were left out as the dashboard says.
- Previews: nothing sent and nothing kept, in three browsers.
- A reload carries the same visit and its clock on, under the same version.
- 52in1's counting API: its 7 tests pass. The Play and the count of people in a version are written together.
- 90 days on 52in1: days 0 to 89 kept, 90 and older deleted by the daily job.
- The readers on a made-up month: early reads ask for enrollment alone, one frozen file, `compare` repeats its numbers, a second read is refused, an uneven split saves no outcomes.
- The ordinary live report has no race version in any outcome row.
- The follow-up: waits until nine days after the last day, reads, and refuses past 90 days.
- The volunteer page in three browsers: nothing kept, nothing sent, the code's contents, a repeated code refused, a code without consent refused, 89 and 90 days.
- The published study page is the templates plus its study. The plan's consent words are the page's.
- `predict` with a stand-in tool: the gate, the folder's contents, the question, one retry, the warning, paste mode.
- `promise`: build, review in the browser, export, rebuild. No request, nothing kept.
- `lab` on a site of my own, menu start and direct start.
- The script: what it keeps and sends, stop clears, a visit with keys and clicks.
- The start guide from the first command to the report.
- `npm test` 81 of 81, and five of the six browser checks in three browsers.
- The Pages build holds only the 28 listed files, and the study page in it is `docs/try/index.html`.
- No private path and no visitor number in any of the 14 commits' documents.

## Not checked

- Anything live: that both versions are running, that counts arrive, the first snapshot, the read date, the test's size and the share it was sized from. No live access and no private files.
- The game and its companion script: what each version signals and in what order, the pause and resume signals, whether a held finger is reported again after a countdown. Not in the folder.
- One case to try on 52in1's local run: the page is hidden at the moment the game gives control, then shown, then the player drives. 52in1's `assets/js/ui/active-play.js` throws away a control signal that arrives while its page is hidden and does not ask again. With my stand-in game, which says control once, 16 s of driving then counted as nothing. B gives control without a tap, so it is the version to try.
- 52in1's player as a whole. I followed its launch steps with a hub page of my own around its modules.
- The baseline command, the private reports and the promise verdicts for each ad and way in. They need the owner's access.
- Whether the real model tools are kept in their folder, and whether the two published predictions were made that way. No outside service was used.
- The load time before and after, and 52in1's other tests. Not in the folder.
- Whether an ad platform's own preloading leaves a cookie that makes a first visit look returning. 52in1's Worker looks for the browsers' own prefetch headers only.
- That codes in messages and files are deleted within 90 days, and that nobody's words are published without their yes. Both are done by hand.
- Node 22.13 itself. I ran on 24.22.
- The figures quoted from outside sources, and the pages as GitHub serves them. I opened nothing outside this folder.
