# How long until someone can play?

[Open Speed checks](https://michaelcrosato.github.io/my-first-tap/dashboard/#speed). Choose a game, then a build or a race start. Look at **From Play to control** and the 15 bars. A short wait and a choppy game can happen together. Compare two rows to find the part worth checking on a real phone.

These are automated runs. They contain no visitor counts. A long wait or a stall is a reason to investigate. It cannot tell us how many people quit or why.

## Read the flags

| Measurement | Good | Check | Slow |
| --- | --- | --- | --- |
| Largest contentful paint (LCP) | Up to 2.5 s | Above 2.5 through 4 s | Above 4 s |
| Play ready to tap | Up to 2.5 s | Above 2.5 through 5 s | Above 5 s |
| Game document loaded after Play | Up to 3 s | Above 3 through 5 s | Above 5 s |
| First control after Play | Up to 5 s | Above 5 through 10 s | Above 10 s |

LCP measures when a large image or block of text becomes visible. The cutoffs follow [Google’s LCP guidance](https://web.dev/articles/lcp). These are lab readings. A field assessment uses the 75th percentile of real page loads. The other limits are **First Tap's own targets**. The five-second target matches the first-look exercise. At ten seconds the player has already waited twice that long without control. These are review prompts, separate from the live test rule.

- A slow LCP points to the size or order of visible assets. Compare it with the time the Play button could be tapped.
- A fast page followed by a slow game document points to the download or the arcade opening. Check sizes and network requests first.
- A fast document followed by late control points to work inside the game. Check the loading screen, setup choices and countdown. The two waits from Play share a starting time. Never add them.
- The game can be ready before its instructions are clear. Look at the full screenshot, including the control size. The two Emberdeep menus use different layouts on the same phone.

## The first 15 seconds

On a typical [60 Hz display](https://web.dev/articles/rendering-performance), a new frame has about 16.7 ms. We watch for actual draw calls on a visible game canvas. Drawing can get ahead of the display. This checks rendering cadence and does not measure how many frames a specific phone displayed.

| Flag | First Tap's test rule |
| --- | --- |
| Smooth | At least 50 frames per second and no observed gap above 100.5 ms |
| Check | Between Smooth and Rough |
| Rough | Below 30 frames per second or any gap of at least 250 ms |
| Unknown | Missing or incomplete readings |

A high average can hide one serious freeze. The motion flag uses the median rate across runs and the longest gap in **any** run. The gap includes the wait to the first frame and the quiet tail at the end. **All runs and test conditions** shows the number of gaps above 100.5 ms, the 95th percentile gap and the renderer for each run. The chart uses a separate median for each second. Check the individual runs before investigating an isolated spike.

## What was tested

Each cold start uses a fresh Chromium browser with Pixel 7 touch emulation at 412 × 839 CSS pixels, a 1.35× CPU slowdown, 15 Mb/s throughput and 70 ms latency. Local copies remove the live service and real network variation. The computer's graphics processor still does the rendering. Compare builds from the same batch, then check the suspected issue on the target hardware.

The script waits for a visible, stable, unobstructed Play link. It observes the largest paint through the five-second look, or until Play becomes usable if later. A genuine touch starts the second timer. There are no uploads, live player events or outgoing requests to a public game.

- **Ferry Go Rising** starts from the matching mock landing page. On the local game, the script chooses Start shift and checks the touch stick, route timer and signs of movement. Some editions show a map while steering is available.
- **my-3D2dge and standalone Emberdeep** start from their own mock pages. The script selects New Game, waits until the Wanderer lands, then moves back and forth by the fountain. It checks player positions. Gallery scenes are different exercises.
- **Grand Torque** uses a local copy of the real ad landing page and its two preview links. The script chooses Drive in A and waits for the automatic rain start in B. It checks the phone renderer, race state, steering and car movement. These starts do not expose outcomes from the live experiment.

For the mock pages the timed script changes only the destination of Play to the matching trusted local game. The public rehearsal opens the captured menu and first move instead. Neither visit is added to the player report.

## Repeat the landing checks on another computer

With this repository alone, install the [team browser tools](team.md#run-the-same-checks-from-the-repository). Run the command once per computer.

```sh
npm run bench:pages
```

This prints the 12 landing times and flags and saves `private/perf/pages.json`. To check one landing use `npm run bench:pages -- my-3d2dge`. The command uses a temporary local server. It never opens a public game. The page-only check ends at the screenshot rehearsal. Full gameplay measurements require the game sources.

## Repeat the game measurements as the site maintainer

Use a trusted copy of 52in1 next to this repository. In a second terminal start the [local arcade](lab.md#grand-torque). Keep other performance tests and graphics work stopped. No cloud credentials are needed.

```sh
node tools/bench/run.mjs --all --runs 3
node tools/bench/assemble.mjs --runs 3
```

With no `--all` the runner checks the two featured ferries, both Emberdeep editions and both Grand Torque starts. To time one build, pass its catalogue ID, for example `node tools/bench/run.mjs my-3d2dge --runs 1`. Use the race ID followed by `-a` or `-b` for one start. Screenshots taken with `--capture` are for diagnosis only.

Raw draws, proof of movement and failed screenshots remain in `private/perf/runs/`. A failed route, lost touch, hidden tab or incomplete sample requires inspection. Never turn a failed run into a zero. The assembler verifies the build, test profile and raw timing trace before writing `private/perf/speed.json`. It omits the raw files and identifiers unrelated to the public builds. Review that file before replacing `dashboard/data/speed.json`. The dashboard itself never runs the game code or queries the owner's player database.
