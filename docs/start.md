# Your first report in about fifteen minutes

Use Node 22.13 or later. Run the commands from the First Tap folder. The game and report need no install or account.

## 1. Try one visit

```sh
node examples/site/serve.mjs
```

Open [Night Lights](http://127.0.0.1:7300/) in a **fresh private window**. Choose **Use local counts**, press **Play** and then **Start puzzle**. The board appears once you can act. Light all nine tiles. Tap to flip a tile and its neighbours, except diagonals.

Tap the same tile every second or two to keep playing. The meter starts with your first move and shows active time to a tenth of a second. If you solve the puzzle early, that finish counts. **Play again** continues the same visit.

When you see **15 seconds of active play reached**, choose **Save this visit** once. Reaching the mark alone saves no file. Check your downloads for `visit.jsonl`. If you keep playing after a download, use only your latest copy in the report. The example sends no measurements anywhere.

**Stop & clear** forgets the browser's counts and returns you to the choice. It can't remove a download. To try without measuring, choose **Skip counting**. The game works with no meter or export.

## 2. Open your report

Stop the server with Ctrl+C, then run the command below. Substitute the actual path of the download if your browser saves elsewhere.

```sh
node bin/first-tap.mjs report "$HOME/Downloads/visit.jsonl" --out private/my-report.html
```

Open `private/my-report.html` in your browser. Did you reach the 15-second mark? Did you choose Play within five seconds? **First input** includes a menu tap. **Active play** is the row for your first real move with control. Compare the number who pressed Play with those who made a move. Check unknowns beside each result. One visit tests the wiring. Wait for more visits before drawing conclusions.

The clock starts with the first action after control becomes available. Menu taps and loading don't start it. A held control counts until released. Between taps, the clock waits for the next one, then adds up to ten seconds. Nothing accrues after the last tap. Pauses and hidden tabs break the gap. For a short game, use finishes and replays in place of later marks. See [measures and comparisons](measures.md) for the file formats and the test rule.

## 3. Connect your game

Serve [first-tap.js](../first-tap.js) and its four modules [clock.js](../src/clock.js), [deltas.js](../src/deltas.js), [counts.js](../src/counts.js) and [stats.js](../src/stats.js). Keep the four modules in `src/` beside `first-tap.js`. Use HTTP or HTTPS. Keep your reports and visit files outside what you serve.

Mark your Play link or button with `data-play` and the part of the page where people act with `data-game`. Add `data-ignore` to the controls for the measurement itself. Keep Pause and other site controls outside the game area. A small landing page can start like this.

```html
<a data-play href="/game/">Play</a>
<script type="module">
  import { firstTap } from '/first-tap.js';
  // Run once after consent. Replace canMeasure() with your own check.
  firstTap.start({ allowed: () => canMeasure() });
</script>
```

**If you save consent before starting**, the new key can make a first visit look like a return. When you know your site just wrote that key on this visit, pass its exact name in `ignoreStorage`. For example, use `firstTap.start({ allowed: () => canMeasure(), ignoreStorage: ['my-consent-choice'] })`. This skips that name in both local and session storage when checking for earlier visits. Only list keys you have permission to check and know are new. Never ignore a key that may show a previous visit. First Tap's own keys cannot be ignored.

Use the same module in the game. If you already have a game script, import the module in it. Call each line below at the moment it describes.

```js
import { firstTap } from '/first-tap.js';
firstTap.start({ allowed: () => canMeasure(), gamePage: true, instrumented: true });
firstTap.loaded();  // The game has finished loading its resources.
firstTap.control(); // A real move can change the game.
firstTap.pause();   // Pause, a menu, an introduction or a countdown.
firstTap.control(); // Control is back.
firstTap.end();     // The game ended.
firstTap.replay();  // The player chose another round. Call control again when ready.
```

For a game on the landing page, call `start` only once, with `instrumented: true` and without `gamePage`. Call `firstTap.pageLoaded()` when its view loads. See the [example game](../examples/site/game.js). For separate pages, use the same origin and tab. A direct game open without a matching landing is skipped. A reload within 30 minutes carries the counts forward.

Send loading and control signals even if the tab is hidden. After a measured Play, a game can finish loading in the background. Those signals count as reached with unknown wait times. The clock waits for a real move in view. A hidden landing on its own creates no visit.

On the landing page, keyboard focus and modifier keys leave the first action open. A keyboard click on Play counts as Play. If Space over a link scrolls the page, it counts as a scroll. Arrow keys still work as game input.

Set `instrumented` only when the game provides the signals. Otherwise missing signals stay unknown. Defaults use `[data-play]` and `[data-game]`. Override them with the `play` and `game` selectors in the options. A single options object can live in your site's own module.

For a website or an app, mark the main action in place of Play. Call `control` when someone can do real work, for example adding a stroke in a drawing app. Pause for a tutorial or a blocking dialog. The clock measures active use. Reading quietly can be valuable and won't show up as active time.

## What you keep

Explain the measurement and retention before asking permission. Importing the module alone does nothing. Start it once permission is granted. Pass a function that checks current permission and call `firstTap.stop()` on withdrawal. Stop clears this browser's records. A site that needs a total for people outside measurement should keep a separate anonymous page count.

The script keeps a tab's stages and elapsed times in session storage and a simple seen flag in local storage. No visitor ID, tap coordinates, keystrokes or typed words go into a visit. A browser with existing site storage looks returning. Blocked storage makes this unknown. If you have trusted site state from before this visit, supply `newVisit` at the landing. Use `true` for confirmed new, `false` for returning and `null` when unsure. This choice still applies if storage fails. Without session storage the script cannot join separate pages. A browser flag alone cannot tell which players returned in a week. Supply return counts separately when you have them.

For a manual export, save `JSON.stringify(firstTap.visit())` once per finished visit, one per line. Skip null results. You can inspect a visit by running the following in that page's browser console.

```js
JSON.stringify((await import('/first-tap.js')).firstTap.visit())
```

For automatic totals, supply the same `endpoint: '/your-counts'` on both pages, to a receiver you operate on this site. Without an address the module sends nothing. At a mark or when the page leaves view, it sends only changes as JSON over POST, with cookies and the referrer omitted. An unchanged visit sends nothing. A later action can move one count from no action to Play. Avoid request logs containing personal data, validate the counts, restrict who can read them and delete them when you're done.

Store each body as one JSON line and run `node bin/first-tap.mjs report private/changes.jsonl`. Include all changes from the same collection period. Keep these files separate from full visit exports. Anonymous sends cannot be retried safely, so a lost send may leave the counts incomplete. Don't use an incomplete file to decide a test.

## Check the example

With Playwright and its browsers installed, `node test/browser/creator.mjs --all` checks made-up visits on Chromium, Firefox and WebKit. It saves screenshots, a download and the example requests in `private/creator/`.
