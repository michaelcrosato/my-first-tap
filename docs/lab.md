# Time a cold start

Use a trusted local copy of a game you can share. Never point the lab at a public site or a creator upload. It needs Playwright and Chromium only for the browser run.

## Grand Torque

With 52in1 next to this checkout, run these in a second terminal. Leave the server running on 7417 and 7418.

```sh
cd ../52in1
node scripts/scan.mjs
pnpm dev
```

From First Tap, install the browser tools once if they are missing and run the check.

```sh
npm install --no-save playwright
npx playwright install chromium
node bin/first-tap.mjs lab
```

Each of three fresh Chromium sessions asks for the landing page as a Pixel 7. The script checks the phone user agent, touch, coarse pointer and the game's own low-detail switch. It saves the first screen, checks whether Play needs a scroll and whether a tap can reach it, and waits for the picture five seconds after arrival. Then it taps Play, takes the menu's first race and holds the steering control for a minute. A missing stage, desktop path, pause or lost touch stops the run.

Open `private/52in1/lab/`. The first run's pictures are here. The others are under `run-2` and `run-3`. The pictures named `pageLoaded`, `boot`, `loaded`, `control` and `active` show the browser finishing the document, the game preparing the race, the title menu, the first playable frame and the first steering input. A screenshot can land a few frames after the signal. The frame's own times, in milliseconds from the landing request, and the game's loading labels are in `runs.json`.

`table.json` gives the median and range for each wait in seconds. The [live report](../adapters/52in1/live.mjs) reads it under Automated runs. These runs tell you what fills the wait. The menu tap is scripted and the hold is deliberate. Neither tells you what a person would do.

## Check the rain start

```sh
node bin/first-tap.mjs lab --rain
```

This opens preview B on the same local landing page, with the same phone, speed and three cold starts. It checks the frame for `first-race=rain`, checks that the Drive menu stays out of view and waits for control before touching Steer. Look for the wet cockpit, mirror and Pit button in `private/52in1/rain-lab/control.png`. The pictures and times stay separate from the original run. Compare Play to game page loaded, loading over, control and first active input in the two tables. For another game that goes straight to play, set `"direct": true` in its site file. A supplied menu selector must stay hidden.

## Change the path or speed

Omit `boot` for a game with no loading screen. Omit `countdown` for a game without one. Set `"countdown": true` to require the signal and capture its picture, as Grand Torque does. The table includes an optional countdown if it was observed in every run. If only some runs have one, check the missing signal before comparing them. A custom site writes to `private/lab` unless you pass `--out`.

Copy the [site file](../adapters/52in1/lab.json) to `private/lab.json`. Change the local landing and frame addresses and the selectors for Play, loading screen, menu choice, control and pressed state. The game sets the named phone flag to true when it takes the phone path. It announces the end of loading, the countdown, control and any pause through the named window event, with `detail` set to `loaded`, `countdown`, `control` or `pause`. The landing link must keep the same tab and the frame must open the configured local file. Use relative assets served from the two local origins. The lab blocks other hosts and API calls and uses the local catalogue for 52in1.

```sh
node bin/first-tap.mjs lab private/lab.json --runs 1 --brief --out private/trial
node bin/first-tap.mjs lab private/lab.json --runs 3 --out private/checked
```

Use the short run through first input with control to tune the speed. It does not produce a table for the report. Adjust the CPU slowdown, download and upload rate in Mbps and latency in milliseconds. Match the median from pressing Play to the game's document loading on real narrow screens. That interval has no menu choice in it. Keep the settings fixed during the full runs and report the spread. A local server and a computer's graphics card still differ from a phone. Check the result on a real phone too.
