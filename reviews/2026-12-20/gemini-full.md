# Gemini: full review of First Tap

First Tap's statistical core, consent boundaries, offline screens, and public allowlists are mostly ready, and its unit and Chromium browser checks pass. Before reading 52in1's live test or handing `first-tap.js` to other creators, fix four high-weight measurement bugs first: a hidden tab during load drops the game's `control` signal (biasing the live test against Version B), reading `live.mjs --read` right after `00:00 UTC` freezes open late-night visits and breaks `follow-up.mjs` nine days later, updating Grand Torque's build during the 7-day return window drops return visits to Grand Torque, and post-Play shell-load bounces are counted as `unknown` instead of misses.

## Findings

### 1. Hiding the tab while the game finishes loading drops the control signal and counts active play as zero

- **Weight:** high
- **Where:** `52in1/assets/js/ui/active-play.js:81-87` and `my-first-tap/first-tap.js:65-68, 136-164, 220-238`
- **What happens:** In `52in1/assets/js/ui/active-play.js`, the game's support signal, loading-complete, pause, and countdown messages are accepted while the tab is hidden, whereas the control-ready message is ignored whenever the document is hidden. Because the support signal was already recorded, `my-first-tap/adapters/52in1/live.mjs:40` treats the visit as supported (`known`). When the visitor returns to the tab and steers, the clock still has no control, so `control`, `active`, `s5`, `s15`, `s60`, and the play record's `first_tap` mark stay unrecorded and count as `0` seconds (`not reached`). This hits live Version B harder than Version A: Version A pauses at the Garage menu until the visitor is visibly looking at the screen and taps Drive, whereas Version B auto-advances from Play straight through loading and countdown into `control`. The same bug hits other creators in `my-first-tap/first-tap.js`: if a visitor clicks Play and switches tabs while `/game` loads and calls `firstTap.start({ gamePage: true, instrumented: true })`, `firstTap.loaded()`, and `firstTap.control()`, `show()` exits before creating `state` or `clock`, and `loaded()` and `control()` return early because `!live()` is true while hidden; returning and playing leaves `loaded`, `control`, and `active` all `false`.
- **Checked by:** Ran Chromium Playwright tests on both modules. For `52in1/assets/js/ui/active-play.js`, sent `signal`, `loaded`, and `countdown`, hid the tab, sent `control`, unhid the tab, and sent `down`/`up`: printed `stages: [ 'pageLoaded', 'signal', 'loaded', 'input' ]` and `snaps: []`. For `my-first-tap/first-tap.js`, clicked `Play` on `/landing`, loaded `/game` hidden while calling `start`, `loaded`, and `control`, then unhid and clicked `[data-game]`: `firstTap.visit()` printed `loaded: false, control: false, active: false`.
- **Change:** In `52in1/assets/js/ui/active-play.js`, when `control` arrives after `signal` while hidden, still set the live flag and forward `control` to `active-clock.js` (which already keeps `visible = false` so no time accrues until a real input in view). In `my-first-tap/first-tap.js`, initialize `state` and `clock` inside `observe()` even when hidden, and let `loaded()` and `control()` arm the clock and record `true` (untimed) when called out of view.

### 2. Freezing the live test right after `00:00 UTC` cuts off midnight sessions and breaks the 7-day return follow-up

- **Weight:** high
- **Where:** `my-first-tap/adapters/52in1/live.mjs:214-247, 274-281`, `my-first-tap/adapters/52in1/follow-up.mjs:104`, and `52in1/cloudflare/api/first-tap.js:29-31`
- **What happens:** `52in1/assets/js/first-tap.js:125` stamps every counter in a visit with the UTC date of arrival, and `52in1/cloudflare/api/first-tap.js:29-31` accepts non-return writes for yesterday's UTC date throughout the next UTC day. Yet `freeze()` in `my-first-tap/adapters/52in1/live.mjs:214,223` treats a UTC day as closed the instant `Date.now()` crosses `00:00:00 UTC` and permanently saves `private/52in1/compare.json` (`flag: 'wx'`). If the owner runs `live.mjs --read` shortly after midnight UTC on `2027-01-02` (`PLAN.md:541`), visitors who pressed Play at `23:59 UTC` and are still driving have `enrolled` without `s15` or `s60` (frozen as misses), and any pre-midnight arrival who presses Play after the read increments `enrolled` on the frozen day in D1 — causing `follow-up.mjs:104` to throw `Enrollment no longer matches the frozen cohort` nine days later and block the return report.
- **Checked by:** Simulated in Node with `node:sqlite`: ran `freeze(plan, query, '2027-01-02')` (`verdict: 'keep it'`), inserted one `enrolled` + `play` row for a late `2027-01-01` arrival pressing Play at `00:05 UTC`, then ran `followUp(frozen.input, query, Date.parse('2027-01-10T12:00:00Z'))`; it threw `Enrollment no longer matches the frozen cohort on 2027-01-01.`
- **Change:** Pass `now = Date.now()` to `freeze()` in `my-first-tap/adapters/52in1/live.mjs` and return `verdict: 'too early'` (writing no `compare.json`) until a settling grace window after `00:00 UTC` on the day after `through` has passed (at least 1 hour if `52in1/assets/js/first-tap.js` caps visit age from `visit.at` to 30 minutes, or after the server's 1-day write window).

### 3. Updating Grand Torque's build during the 7-day return window (or returning via Game Night) drops return visits to Grand Torque

- **Weight:** high
- **Where:** `52in1/assets/js/account/plays.js:197`, `52in1/assets/js/ui/tap-player.js:23-24`, and `52in1/assets/js/ui/player.js:395`
- **What happens:** `52in1/assets/js/account/plays.js:197` skips `checkReturn()` whenever the opened game is Grand Torque, delegating Grand Torque returns solely to `followRace()` in `52in1/assets/js/ui/tap-player.js:39`. However, `followRace()` exits unless the build filename ends with the exact timestamp `persistent-20261212-062233.html`, and `52in1/assets/js/ui/player.js:395` skips `followRace()` during Game Nights and frame views. If the owner reads the 15-second test on `2027-01-02` and ships a new Grand Torque build (to keep Version B or start the next test, `PLAN.md:554`) before the 9-day return window closes, or if an assigned player returns to play Grand Torque with friends in a Game Night, neither file calls `checkReturn()` and those return visits are lost.
- **Checked by:** Read only (`52in1/assets/js/account/plays.js:197`, `52in1/assets/js/ui/tap-player.js:23-47`, `52in1/assets/js/ui/player.js:395`).
- **Change:** Remove the hardcoded single-build timestamp check for return detection in `52in1/assets/js/ui/tap-player.js:24` (any instrumented non-upload build of Grand Torque can report active input), and in `52in1/assets/js/account/plays.js:197` call `checkReturn()` for Grand Torque whenever `followRace()` is not active for that play (such as Game Night or an uninstrumented build).

### 4. Visitors who press Play on 52in1 and leave while the arcade shell loads are counted as `unknown` instead of misses

- **Weight:** high
- **Where:** `my-first-tap/adapters/52in1/live.mjs:37-42, 88-93`, `my-first-tap/adapters/52in1/follow-up.mjs:43-45, 113`, and `52in1/assets/js/ui/tap-player.js:31`
- **What happens:** On 52in1's landing page, `play` and `enrolled` are sent on the click only after `52in1/assets/js/first-tap.js:163` verifies `sessionStorage` works in that tab. Yet `joined` is not sent until `52in1/assets/js/ui/tap-player.js:31` runs — after navigating to `/#/play/...`, booting the hub scripts, and downloading the ~560 KB brotli `games.json` catalogue (`52in1/cloudflare/site.js:25`). Anyone who taps Play and closes the tab during that wait leaves `play = 1, joined = 0`. `live.mjs:39` classifies `plays - joined` as `unjoined` (`unknown`) on every stage from `pageLoaded` to `s60`. While `compare()`'s A-vs-B verdict counts `unknown` as missed, `live.html` and `compare().main` compute `reached / (total - unknown)`, inflating reported 15-second shares (and flagging the report `Unreliable` past 20%). In `follow-up.mjs:43,113`, those bounces widen `unknown` so `b.range[0] > a.range[1]` fails and `All assigned` prints `Too few to tell` unless B lifts 7-day return rates by more than the entire post-Play bounce rate.
- **Checked by:** Simulated 100 new arrivals in Node (`50` pressed Play, `20` left before `joined`, `30` loaded the game, `10` reached `s15`): `summarize(counts(rows))` printed `s15.rate: 0.125` (`12.5%`, `20 unknown`) instead of `10.0%` (`10 / 100`).
- **Change:** Send `joined` from a tiny early bootstrap check as soon as the arcade document opens with `52in1:first-tap` in `sessionStorage` (before fetching `games.json`), so visitors who leave while the catalogue downloads record `joined = 1, pageLoaded = 0` (`missed` at `Game page loaded`) instead of `unknown`.

### 5. `first-tap.mjs test` does not verify image dimensions, so a mismatched screenshot aborts the volunteer study mid-run and wipes answers

- **Weight:** high
- **Where:** `my-first-tap/src/volunteer.js:18-38` and `my-first-tap/volunteer/run.js:50`
- **What happens:** `predict.js:186` and `prediction-report.js:104` check every PNG/JPEG header with `imageSize()` against `screen.width` and `screen.height`, but `buildPage()` in `src/volunteer.js:23-28` checks only PNG/JPEG magic bytes. If a creator builds a volunteer page before running `predict` and declares CSS dimensions (`390 × 844`) for a 2× Retina screenshot (`780 × 1688`), `first-tap.mjs test` succeeds (`Test ready`). When a consenting volunteer reaches that screen, `volunteer/run.js:50` sees `picture.naturalWidth !== screen.width`, calls `stop()`, deletes all answers entered so far, and shows `Test closed` with no reason.
- **Checked by:** Ran `node bin/first-tap.mjs test study.json --out <tmp>/try` where screen 2's PNG header was `2 × 2` while `study.json` declared `390 × 844`: CLI exited `0` (`Test ready in <tmp>/try/index.html`). Opened `try/index.html` in Chromium, agreed, answered Picture 1, and clicked `Next picture`: `#stopped` (`Test closed`) appeared immediately and cleared all inputs.
- **Change:** Call `imageSize(image)` inside `buildPage()` in `my-first-tap/src/volunteer.js` and throw when `width !== screen.width || height !== screen.height` (updating the 3-byte stub buffers in `my-first-tap/test/volunteer.test.mjs:39-40` to valid PNG/JPEG headers).

### 6. Saving a consent flag in `localStorage` or `sessionStorage` before `firstTap.start()` marks every new visitor as returning, and blocked storage ignores `newVisit`

- **Weight:** high
- **Where:** `my-first-tap/first-tap.js:18-24` and `my-first-tap/docs/start.md:27-33, 50-54`
- **What happens:** `docs/start.md:30,50` tells creators to start `firstTap.start({ allowed: () => canMeasure() })` once permission is granted. `fresh(override)` in `first-tap.js:20` sets `first = !localStorage.length && !sessionStorage.length`. On any site that stores the visitor's consent choice (or any theme/router state) in `localStorage` or `sessionStorage` right before calling `firstTap.start()`, storage length is already non-zero, so 100% of first-time consenting visitors get `new: false` (`Returning`) and `New visits` in the report stays `0`. In addition, `localStorage.setItem(prior, '1')` runs inside `try` before returning `override`, so when storage is blocked and the site passes `newVisit: true` or `newVisit: false` (`docs/start.md:54`), `catch` returns `null` and discards `newVisit`.
- **Checked by:** Verified `fresh()` behavior in Chromium/Node: writing a consent key to `localStorage` before `firstTap.start()` yields `visit().new === false` (`countVisits` produces `total: 0, returning: 1`); throwing on `localStorage.setItem` with `newVisit: true` yields `visit().new === null`.
- **Change:** In `my-first-tap/first-tap.js:18-24`, return `override ?? null` inside `catch`, add an optional `ignoreStorage` key prefix/list for the site's consent key (as `52in1/assets/js/first-tap.js:57` does for `ai-hub:consent-`), and warn next to `canMeasure()` in `docs/start.md` about storing consent in web storage before `firstTap.start()`.

### 7. `src/counts.js` turns missing active-play durations and untimed arrivals into `missed` (`0`) instead of `unknown`

- **Weight:** high
- **Where:** `my-first-tap/src/counts.js:29-36, 48-52`
- **What happens:** First, when a visit in `visits.jsonl` has `active: 2.5` (or `active: true`) and `seconds` is `null` or omitted, `src/counts.js:51` evaluates `row.seconds >= Number(mark.slice(1))`. Because `null >= 5` and `undefined >= 5` are `false` in JavaScript, `s5`, `s15`, and `s60` are set to `false` (`missed`, `0 unknown`) and even overwrite explicit `s5: true` or `s15: null` fields. Second, `docs/measures.md:20` tells creators to use `arrived: true` *"for a seen page with no time"*, yet `src/counts.js:32` computes `row.play - (row.arrived === true ? 0 : row.arrived)`, treating an untimed arrival as `0` seconds from request and marking `found: false` whenever `play > 5`.
- **Checked by:** Ran `summarize(countVisits([{ kind: 'players', new: true, arrived: 0.5, active: 2.5, seconds: null }]))` in Node: printed `s15: { reached: 0, total: 1, unknown: 0, missed: 1, rate: 0 }`. Ran `summarize(countVisits([{ kind: 'players', new: true, arrived: true, play: 6.0 }]))`: printed `found: { reached: 0, total: 1, unknown: 0, missed: 1, rate: 0 }`.
- **Change:** In `my-first-tap/src/counts.js:51`, when `reached(row.active)` is `true` and `row.seconds == null`, leave `row[mark]` as `row[mark] ?? null` (`unknown`). On line 32, leave `row.found` as `null` (`unknown`) when `row.arrived === true` (and update the `arrived: true` test helper in `my-first-tap/test/measures.test.mjs:39` to `arrived: 0`).

### 8. Pasting multi-line formatted JSON into `predict --paste` cascade-fails every remaining picture in the study

- **Weight:** medium
- **Where:** `my-first-tap/src/predict.js:194-210`
- **What happens:** `predict --paste` reads one terminal line per attempt (`JSON.parse((await answers.next()).value)`). Copying a model's JSON block from almost any chat window pastes multi-line pretty-printed JSON (`{\n  "taps": ...\n}`). Line 1 (`{`) and line 2 (`"taps": [`) consume both attempts for Picture 1 (marking it `null`), and the remaining lines of that single paste immediately consume attempts for Picture 2, Picture 3, and beyond, marking the whole study `unknown`. Pressing `Ctrl+D` (EOF) also loops through every remaining picture twice instead of stopping.
- **Checked by:** Ran `node bin/first-tap.mjs predict study.json --paste` on a two-screen study piping `JSON.stringify(validAnswer, null, 2)`: exited `0` and saved `predictions.json` with `[ [ 'ad', null ], [ 'page', null ] ]`.
- **Change:** In `my-first-tap/src/predict.js`, buffer pasted lines until a complete balanced JSON object `{...}` is read before calling `JSON.parse`, and exit cleanly when `answers.next()` returns `{ done: true }`.

### 9. `first-tap.mjs compare --out` locks the output file even when the verdict is `"too early"`

- **Weight:** medium
- **Where:** `my-first-tap/bin/first-tap.mjs:81-83` and `my-first-tap/docs/measures.md:78-79`
- **What happens:** `docs/measures.md:78-79` instructs creators to run `node bin/first-tap.mjs compare private/test.json --out private/verdict.json` and says *"Save only the final decision."* Unlike `adapters/52in1/live.mjs:230,279` (which writes no file on `"too early"`), `bin/first-tap.mjs:82` writes `{ "verdict": "too early" }` to `--out` with `flag: 'wx'`. If run a day early, the later real read fails with `EEXIST: file already exists`.
- **Checked by:** Ran `node bin/first-tap.mjs compare plan0.json --out <tmp>/verdict.json` with `days: []` twice: first run printed `Saved <tmp>/verdict.json` containing `"verdict": "too early"`; second run exited `1` with `EEXIST: file already exists`.
- **Change:** In `my-first-tap/bin/first-tap.mjs:81-83`, when `result.verdict === 'too early'`, print `pretty(result)` to stdout and skip writing `values.out`.

### 10. A failed file import on the dashboard's Visit report tab leaves the report blank on later visits to the tab

- **Weight:** medium
- **Where:** `my-first-tap/dashboard/app.js:142, 162-163, 183-197`
- **What happens:** `byId('file').onchange` overwrites module-scoped `custom` on line 191 before `show('import')` validates it with `renderReport(css, custom)`. If a teammate imports a valid visit file (`reportMode = 'import'`), then accidentally opens a non-counts JSON file (such as `made-up-gain.json` from Split test, which has `kind: 'players'` and no `total`), `custom` is left holding the invalid object. Leaving `#report` and coming back calls `show('import')` outside `try/catch`, throwing an unhandled error and leaving the report `<iframe>` empty.
- **Checked by:** Tested in Chromium Playwright: imported `example.jsonl` on `#report`, then imported `{ "kind": "players", "from": "play", "target": 2402, "days": [] }`, switched to `#overview` and back to `#report`: page threw `Counts must be whole numbers at least zero.` and `iframe.srcdoc.length` was `0`.
- **Change:** Validate and render `const html = renderReport(css, next)` inside `onchange` before assigning `custom = next`.

### 11. Double-escaped `replaceAll('\\r\\n', '\\n')` in `dashboard/study.js` breaks the inline CSP hash on Windows checkouts

- **Weight:** medium
- **Where:** `my-first-tap/dashboard/study.js:134-136`
- **What happens:** Unlike `src/promise.js:317` (`.replaceAll('\r\n', '\n')`), `dashboard/study.js:134` writes `.replaceAll('\\r\\n', '\\n')`, matching literal backslash characters instead of CRLF. There is no `.gitattributes` file forcing LF. On Windows with default `core.autocrlf=true`, `Function.prototype.toString()` embeds `\r\n` from `score.js` and `volunteer-score.js`; SHA-256 hashes `\r\n`, the browser's HTML parser normalizes `<script>` contents to `\n` before checking `script-src 'sha256-...'`, and CSP blocks the entire scorer script on `dashboard/review/volunteers.html` (`pictures/desktop-18-dashboard-volunteers-1.png`, `pictures/desktop-38-page-scorer-1.png`).
- **Checked by:** Tested in Chromium Playwright with an inline script containing `\r\n` passed through `.replaceAll('\\r\\n', '\\n')` and hashed into `script-src 'sha256-...'`: Chromium blocked execution (`Executing inline script violates the following Content Security Policy directive`) and the script did not run.
- **Change:** Change `.replaceAll('\\r\\n','\\n')` to `.replaceAll('\r\n','\n')` on `my-first-tap/dashboard/study.js:134`.

### 12. The live test bundles four changes into Version B while `freeze()` discards intermediate arm stages, screen sizes, and ad ways-in

- **Weight:** medium
- **Where:** `my-first-tap/adapters/52in1/live.mjs:214-262`, `my-first-tap/src/compare.js:58-122`, and `52in1/lp/grand-torque/index.html:46, 86-90`
- **What happens:** Version B simultaneously skips the Garage menu, switches to cockpit view with rearview mirror, adds wet-track rain handling, and adds pit stops — while keeping `"Touch Steer to start"` with no gas pedal (the main obstacle both models flagged on Screen 6 in `dashboard/data/predictions.json:103,215`, with no model or volunteer run on Version B's screens). Meanwhile `/grand-torque` receives traffic from non-rain prompt/build ads (`Did I waste a day?`, `Steal my prompt.`) and both narrow phones and wide desktops. Although D1's `first_tap_daily` stores `loaded`, `input`, `control`, `active`, waits `ms`, `screen`, and `source` per `arm`, `freeze()` (`live.mjs:232-235`) queries only `enrolled`, `play`, `joined`, `pageLoaded`, `signal`, `s5`, `s15`, and `s60` pooled across all screens and ads. If `compare` returns `no clear difference` or `drop it`, the owner cannot tell whether skipping the menu raised `Play -> active` while wet cockpit driving hurt `active -> 15s / 60s`, or whether B won on phone rain-ad visitors while losing on desktop/prompt-ad visitors — and D1 deletes `first_tap_daily` after 90 days.
- **Checked by:** Read only (`my-first-tap/adapters/52in1/live.mjs:232-262`, `my-first-tap/dashboard/data/predictions.json:95-108,205-218`, `52in1/cloudflare/migrations/0031_first_tap.sql:3-8`, `52in1/lp/grand-torque/index.html:46-90`).
- **Change:** Keep `compare()`'s fixed primary decision rule unchanged, and once `freeze()` passes the target check on a closed day, also snapshot arm-level `loaded`, `input`, `control`, `active`, waits, and `screen`/`source` breakdowns into `private/52in1/` for post-verdict diagnosis.

### 13. `lab` requires a `countdown` signal and boot selector, so games without a pre-play countdown hang for 80 seconds and fail

- **Weight:** medium
- **Where:** `my-first-tap/src/lab.js:13-17, 36-39, 159, 179` and `my-first-tap/docs/lab.md:31-40`
- **What happens:** `docs/lab.md:31-40` tells creators how to copy `lab.json` for another game, yet `walk()` in `src/lab.js:179` unconditionally waits up to 80 seconds for `phase('countdown')`, and `labTable()` throws `Missing or out of order: Countdown` whenever `times.countdown` is absent. Non-racing games and apps without a countdown cannot finish a `lab` run without faking a `countdown` event.
- **Checked by:** Ran `labTable()` in Node on a complete automated phone run omitting `times.countdown`: threw `Missing or out of order: Countdown`.
- **Change:** Make `countdown` (and `site.boot`) optional in `my-first-tap/src/lab.js`, waiting for `phase('countdown')` and adding the `Countdown` row only when `site.countdown` is enabled or observed.

### 14. Volunteer and practice codes wrapped across lines by email or chat apps fail validation

- **Weight:** medium
- **Where:** `my-first-tap/src/volunteer-score.js:47-49`, `my-first-tap/src/volunteer.js:119`, and `my-first-tap/dashboard/score.js:4, 10`
- **What happens:** Generated `FT1.` and `PRACTICE1.` codes are roughly 700–1,500 characters long (`pictures/desktop-08-volunteer-code.png`, `pictures/phone-08-volunteer-code.png`). Email clients and terminals often wrap lines at 72–80 characters when volunteers send codes privately. `decode()` and `score()` call `.trim()` only and test `/^FT1\.[a-zA-Z0-9_-]+$/`, rejecting any code with an interior newline or space.
- **Checked by:** Inserted `\n` at column 76 of a valid `FT1.` code in Node and called `decode(study, code.trim())`: threw `Check the complete volunteer code, study version, date and consent.`
- **Change:** Normalize `code = code.replace(/\s+/g, '')` before checking length and base64url characters in `my-first-tap/src/volunteer-score.js:47` and `my-first-tap/dashboard/score.js:4`.

### 15. The dashboard's Predictions tab tells teammates to "Tap the markers to inspect their guesses", but markers do nothing when tapped

- **Weight:** medium
- **Where:** `my-first-tap/dashboard/app.js:206`, `my-first-tap/src/prediction-report.js:112-113`, and screens `pictures/desktop-17-dashboard-predictions-1.png` / `pictures/phone-18-dashboard-predictions-1.png`
- **What happens:** The lead text on `dashboard/#predictions` says *"Tap the markers to inspect their guesses."* Inside `review/predictions.html`, markers are inert `<span class="mark" aria-hidden="true">` circles on a zero-script page; tapping them does nothing, and on phones (`pictures/phone-37-page-predictions-1.png`, `pictures/phone-37-page-predictions-2.png`) the matching list sits below the fold.
- **Checked by:** Inspected `pictures/desktop-17-dashboard-predictions-1.png`, `pictures/phone-18-dashboard-predictions-1.png`, and `my-first-tap/src/prediction-report.js:112-113` (read only).
- **Change:** Either change `my-first-tap/dashboard/app.js:206` to *"Match each numbered marker on the picture to the list beside it"*, or turn each marker into an `<a class="mark" href="#...">` link with a `title` attribute pointing to its entry in the list.

### 16. `bin/first-tap.mjs report` rejects `.ndjson` files even though the dashboard's file picker accepts `.ndjson`

- **Weight:** low
- **Where:** `my-first-tap/bin/first-tap.mjs:41-47` and `my-first-tap/dashboard/app.js:146, 190`
- **What happens:** `dashboard/app.js:146` advertises `accept=".json,.jsonl,.ndjson"`, while `bin/first-tap.mjs:41` checks `String(file).endsWith('.jsonl')`. Passing a `.ndjson` file to `first-tap.mjs report` fails with `Counts must be whole numbers at least zero.` (1 line) or `Check the JSON in the input file.` (2+ lines).
- **Checked by:** Ran `node bin/first-tap.mjs report <tmp>/visit.ndjson` (1 line) and `visits.ndjson` (2 lines): both exited `1` with those errors.
- **Change:** Match `/\.(?:jsonl|ndjson)$/i.test(String(file))` in `my-first-tap/bin/first-tap.mjs:41`.

### 17. Step 3's requirement that 52in1's clock passes `test/vectors/clock.json` is not run by either test suite

- **Weight:** low
- **Where:** `my-first-tap/PLAN.md:183, 225, 526`, `my-first-tap/test/clock.test.mjs:1-34`, and `52in1/scripts/first-tap.test.mjs`
- **What happens:** `PLAN.md:183,225` states that 52in1's clock passes `test/vectors/clock.json`. Although `52in1/assets/js/ui/active-clock.js` currently matches `my-first-tap/src/clock.js`, neither test suite imports `52in1/assets/js/ui/active-clock.js`, so future edits in `52in1` can drift without failing tests.
- **Checked by:** Grepped `active-clock` across `my-first-tap/` and `52in1/`: imported only by `52in1/assets/js/ui/active-play.js:6`.
- **Change:** Add a sibling-checkout parity test in `my-first-tap/test/clock.test.mjs` (guarded by `existsSync` like `my-first-tap/test/baseline.test.mjs:49`) or run `clock.json` in `52in1/scripts/first-tap.test.mjs`.

### 18. Direct `counts.json` files can pass `seen < measured` and negative wait times through `summarize()`

- **Weight:** low
- **Where:** `my-first-tap/src/counts.js:95-119` and `my-first-tap/src/render.js:57-61`
- **What happens:** When rendering a `counts.json` summary directly, `summarize()` does not check that `seen >= measured` or that raw `waits` array entries are non-negative. `{ "seen": 2, "measured": 5 }` renders `Not measured: -3`, and `{ "waits": { "active": [-5, 10, 20] } }` passes because median and p75 are positive.
- **Checked by:** Ran `report({ counts: { kind: 'players', total: 3, seen: 2, measured: 5, stages: { active: { reached: 3 } }, waits: { active: [-5, 10, 20] } } })` in Node: rendered `Not measured` as `-3` without error.
- **Change:** In `my-first-tap/src/counts.js:95-112`, check `seen >= measured` when both are non-null and require every element of a `waits` array to satisfy `Number.isFinite(v) && v >= 0`.

### 19. Keyboard `Tab` navigation and arrow/page scrolling on the landing page count as `"Other control"`

- **Weight:** low
- **Where:** `my-first-tap/first-tap.js:209-215` and `52in1/assets/js/first-tap.js:154-156`
- **What happens:** Both landing-page `keydown` handlers classify `Tab`, modifier keys, and `ArrowDown`/`PageDown` scrolling keys as `other` (`Other control`) before focus reaches Play or `scroll` fires (and `my-first-tap/first-tap.js:211` records `action: 'play'` on `Space` over `<a data-play>` even though links do not activate on `Space`). Desktop and keyboard-navigation visitors have their first action misclassified.
- **Checked by:** Read only (`my-first-tap/first-tap.js:209-215`, `52in1/assets/js/first-tap.js:154-156`) and checked `countVisits` on `{ action: 'play', play: false }`.
- **Change:** Ignore modifier/focus keys (`Tab`, `Shift`, `Control`, `Alt`, `Meta`, `Escape`) and scroll keys (`ArrowUp`, `ArrowDown`, `PageUp`, `PageDown`, and `Space` outside buttons) in the landing `keydown` first-action listener, and only treat `Space` on `[data-play]` as `play` when the element is not an `<a>` link.

### 20. Duplicate image validators, Newcombe intervals, and 90-day response loaders can be unified

- **Weight:** low
- **Where:** `my-first-tap/src/promise.js:50-60, 355`, `my-first-tap/src/predict.js:121-141`, `my-first-tap/src/prediction-report.js:103-106`, `my-first-tap/src/volunteer.js:23-28, 116-117`, `my-first-tap/src/compare.js:20-30`, and `my-first-tap/adapters/52in1/follow-up.mjs:31-42`
- **What happens:** Four modules implement their own PNG/JPEG inspection (`promise.js` checks symlink containment without `imageSize`, `predict.js` and `prediction-report.js` check `imageSize` without symlink containment, `volunteer.js` skipped `imageSize` and caused Finding 5, and `promise.js:355` lacks `privatePath()`). Newcombe's Wilson difference interval is written twice (`compare.js` and `follow-up.mjs`), and 90-day volunteer JSONL loading is written twice (`volunteer.js` and `live.mjs:268-269`).
- **Checked by:** Read only — compared all four image loaders, both Newcombe implementations, and both JSONL loaders.
- **Change:** Export `newcombe()` from `my-first-tap/src/stats.js`, export one `readResponses()` helper from `my-first-tap/src/volunteer.js` for `live.mjs`, and share one local-image loader that enforces both folder containment and `imageSize()`.

## Checked and fine

- Unit suites pass out of the box with zero install: `npm test` in `my-first-tap/` (81/81) and `node --test scripts/first-tap.test.mjs` in `52in1/` (7/7).
- `size()` matches all 15 entries in `PLAN.md`'s sample-size table, and a 5,000-trial Monte Carlo simulation of `compare()` at `N = 2,402` (`15%` vs `18%`, `60s` at `7%`) gave `79.8%` power and `2.6%` false-keep rate under the null.
- `wilson()`, `share()` (`unknown * 5 <= total` 20% reliability cutoff and `[reached/total, (reached+unknown)/total]` bounds), `waitTimes()`, `histogram()`, and `splitProbability()` (including `0/0`, `0/1`, `0/5000`, and around the `0.001` cutoff) are mathematically sound.
- `src/clock.js` passes all 13 timeline vectors in `test/vectors/clock.json` (menus, countdown with finger already held, pause, hidden tab, 8s vs 30s gaps, single forgotten tap, lost touch, two games, no control signal, short game, overlapping hands, and reload without double counting).
- `src/deltas.js` (`changes` and `readRows`) handles out-of-order additive patches, action transitions (`none` to `scroll`/`play`), `heldBack` transitions, prototype-pollution payloads (`__proto__`), and 50,000-visit / 50,000-delta files in under 100 ms.
- Chromium Playwright suites (`creator.mjs`, `dashboard-game.mjs`, `split.mjs`, `team.mjs`, `feedback.mjs`) all pass end-to-end with zero unexpected network requests or horizontal overflow at `390px` and `1280px`.
- Four kinds of evidence (`players`, `volunteers`, `automated`, `predictions`) are strictly separated in `counts.js`, `render.js`, `live.mjs`, and `volunteer.js`.
- Model isolation in `src/predict.js` runs each query in a fresh temporary directory with neutral filenames (`picture-1.jpg`), strips private target labels, disables dangerous tools, and gates every model on a denied `../answer.txt` probe before sending any picture.
- Volunteer privacy holds in `volunteer/` and `docs/try/index.html`: `default-src 'none'` CSP, zero storage or network calls, pictures removed before questions appear, `stop()` clears state on hide during a timed picture, all 6 embedded images contain no EXIF/tEXt personal metadata, `PRACTICE1.` codes strip typed text and cannot enter `add`, and 90-day expiry purges old responses on `add`/`--refresh`.
- HTML injection and XSS defenses hold across `render.js`, `promise.js`, `prediction-report.js`, `volunteer.js`, `dashboard/feedback.js`, and `dashboard/split.js` (escaped text/JSON `<script type="application/json">` with `<` escaped as `\u003c` and strict CSPs).
- 52in1's worker and API (`52in1/cloudflare/worker.js`, `52in1/cloudflare/api/first-tap.js`, `52in1/cloudflare/api/plays.js`, `52in1/cloudflare/api/app.js`, `52in1/privacy-measuring-visits.txt`) enforce anonymous credential-free `seen` counts, `mayKeep`/GPC consent checks, closed-list `wayIn` validation, atomic `play` + `enrolled`/`unassigned` D1 batches, speculative-prefetch cookie suppression on Grand Torque, 90-day cron deletion of `first_tap_daily`, and matching privacy-page disclosures.
- GitHub Actions workflows (`.github/workflows/tests.yml`, `.github/workflows/volunteer.yml`) use minimal permissions, `persist-credentials: false`, and `dashboard/build.js`'s static allowlist so nothing under `private/` can be deployed.
- Phone (`390 × 844`) and desktop (`1280 × 800`) screens in `pictures/` are legible, unclipped, and responsive across volunteer consent/trial/code views, Night Lights, reports, promise gallery, split-test simulator, and feedback board (aside from Findings 10, 11, and 15).

## Not checked

- Live 52in1 D1 counts, Cloudflare credentials, and the owner's `private/52in1/` baseline, promise audit, and frozen test files, which are intentionally omitted from this folder and offline sandbox.
- Firefox and WebKit Playwright browser runs (`--all` and `test/browser/volunteer.mjs`), because headless Firefox cannot create a user namespace inside this Linux container sandbox (`ENOSYS`); Chromium was run directly.
- Grand Torque's game HTML and `52in1/lib/hub/companion.js` in-frame event emitter, which are not included in the `52in1/` snapshot (verified their parent-frame protocol in `52in1/assets/js/ui/active-play.js` and `my-first-tap/src/lab.js`).
- Live `claude` and `codex` CLI model invocations in `src/predict.js`, because external network services are off-limits (checked via local scripted adapter tests and code review).
