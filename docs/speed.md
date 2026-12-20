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

A high average can hide one serious freeze. The motion flag uses the median rate across runs and the longest gap in **any** run. The gap includes the wait to the first frame and the quiet tail at the end. **All runs and test conditions** shows the number of gaps above 100.5 ms, the 95th percentile gap and the renderer for each run. The chart uses a separate median for each second. Orange marks the second in which the longest gap began. When every run's longest gap exceeds 100.5 ms and all those start times fall within one second of each other, the dashboard shows the time window to inspect. Check the individual runs before investigating an isolated spike.

## A ferry pause worth tracing

In all three steering runs of the Opus 5.5 xhigh ferry, the longest draw gap began 12.79 to 12.97 seconds after the first touch. For Astra xhigh it began 8.80 to 9.01 seconds in. Both averaged close to 60 frames per second.

We separately recorded browser CPU profiles during the same first trip in Opus xhigh, Astra xhigh and Astra low. In all three, converting music samples, preparing audio buffers and writing the local music cache coincided with the longest pause. Those profiles time animation callbacks. They are separate from the dashboard's canvas draw measurements.

We repeated the route in each xhigh build using an isolated browser. We reset game progress between attempts. The three middle attempts retained the local audio cache. Times below are the longest gaps between animation callbacks, rounded to milliseconds.

| Attempt | Opus cache entries before → after | Opus gap | Astra cache entries before → after | Astra gap |
| --- | --- | --- | --- | --- |
| Fresh start | 0 → 1 | 223 ms | 0 → 1 | 198 ms |
| Second | 1 → 3 | 148 ms | 1 → 1 | 26 ms |
| Third | 3 → 4 | 226 ms | 1 → 1 | 30 ms |
| Fourth | 4 → 4 | 66 ms | 1 → 1 | 29 ms |
| After clearing the test music cache | 0 → 1 | 220 ms | 0 → 1 | 199 ms |

Try moving sample conversion to a worker, transferring the finished buffer once and writing the cache when there is spare time. Compare that with a small prebuilt opening loop. Check both a fresh device and one that can reuse the music. Repeating the trip also warms other resources, and profiling adds work. These results identify what to test. They cannot establish that a particular player experienced a pause or left because of it.

To reproduce the investigation on your own trusted local game, record the browser's [Performance panel](https://developer.chrome.com/docs/devtools/performance/reference) during a first trip. Match long tasks to the gap times, look at the calls on the main thread and repeat with a fresh and a populated cache. Keep diagnostic profiles separate from the ordinary timing runs.

## Decide what to prepare in advance

Open **What to try next** in [Speed checks](https://michaelcrosato.github.io/my-first-tap/dashboard/#speed). Each suggestion is a change to test on that build. Its likely benefit still needs a measurement.

- **Grand Torque** builds the road and prepares lighting before the first race. Try saving fixed road textures with the game. Prepare the first camera and necessary mirrors before warming other views. Keep moving reflections and changing weather live.
- **Ferry Go Rising** can prepare the scenery needed for the first trip before alternate areas. Compare the cost of prebuilt banks and rooftops with generating them on an older device. Test bringing in the chosen language first, with a fallback and the other languages still available on demand.
- **my-3D2dge** can try a precomputed attack-range table for default characters. In standalone Emberdeep, check the size of the New Game control as well as frame rate. Treat the animation that lands the character separately from preparation.

The calculator compares **only the work that one new asset replaces**. Enter the extra compressed download in decimal kB, throughput in Mb/s, time to generate the asset on the device, and time to unpack it and send it to the graphics processor. Add the request delay only for a separate request that the player must wait for.

    Transfer time in ms = extra kB × 8 / Mb per second
    Saving in ms = generation time − transfer time − request delay − unpack time

In the older-phone example, 600 extra kB at 15 Mb/s costs 320 ms in transfer. Another request costs 70 ms and unpacking takes 180 ms. Against 1,200 ms of generation, prebuilding saves 630 ms. At 3 Mb/s, the same choice adds 650 ms instead. Change the device timings independently of the connection speed. The values in the calculator are examples. The sizes shown above it come from the whole local game HTML and a level-six gzip trial. They leave out other requests, and some games can start before the whole file arrives.

Check both versions on the target phone with a cold and a warm cache. Watch first control, memory pressure and the next 15 seconds. Deferring work can simply move the stall into play. Reject that trade if it makes the first move worse.

## Help during a real wait

The dashboard offers an optional **Preview the loading hint** only after a measured loading stage exceeds five seconds. For the mock campaigns the document load is a prompt to investigate. Confirm that a visitor is actually blocked before adding a message. Never cover a working control. A long menu choice, countdown or character animation by itself does not justify a loader.

The two Grand Torque starts have a separate three-run check of when loading ended, before the menu choice or countdown. With a verified loading wait over ten seconds, the preview also lets the tester practise steering. It stops at the last measured milestone. This is a rehearsal only, independent of the active-play clock, visitor counts and the live experiment.

For a real implementation, show the current step and next step using actual progress signals. Use a time estimate only when it is reliable. Avoid fabricated percentages. Keep animation light, respect reduced motion, support choosing to wait and hand control back immediately. Require a new input for real play. These cutoffs are First Tap's design choices. See [Nielsen Norman Group on response times and feedback](https://www.nngroup.com/articles/response-times-3-important-limits/) for the rationale. Only a controlled test could tell us if a hint helps visitors stay.

## What was tested

The saved batch covers three starts on each of 14 paths. These are ten Ferry builds, two Emberdeep editions and the two live-test openings of one Grand Torque build on the local arcade. The first steering and movement pictures come from separate captures. Taking screenshots during the 15-second hold would itself affect the timing.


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

To repeat the independent preparation check, run both full [cold starts](lab.md) and then `node tools/bench/preparation.mjs`. Inspect `private/perf/preparation.json` before replacing `dashboard/data/preparation.json`. The check uses only game file sizes and automated loading stages. The timing from this separate set of runs should never be subtracted from the speed panel's total.
