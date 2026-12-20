# First Tap · Three-minute demo

**Before presenting** — Open [Overview](https://michaelcrosato.github.io/my-first-tap/dashboard/) in a clean browser profile.
Use one tab for the game and its results. Preload the other links below in separate tabs.
Keep feedback empty and private material off screen. For an offline rehearsal, run `npm start` and use
[the local dashboard](http://127.0.0.1:7300/). Skip external game previews when offline.

## 0:00–0:30 · Show the mismatch

Scroll to **From ad to first race**. Point to the rainy cockpit and then the dry track.

> You tapped an ad to race in the rain. You saw a cockpit and a pit stop. Now you’re looking at a dry
> track from behind the car. Would you stay? First Tap helps game creators find where new visitors
> stop, ask what they expected and test a change.

## 0:30–1:30 · Play and measure

Choose **Start your playtest → Play with a report**. Tap the same tile every second or two.
Pause for three seconds. Resume and keep tapping until the clock reaches 15 seconds. Choose **View my results**.

> The clock starts with my first move. Watch it stop when I pause. It also excludes time in a hidden tab.
> Our main question is how many new visitors who saw the landing page reached 15 seconds of active play.
> This puzzle shows one practice visit.

Switch to **Sample report**.

> These ten visits are made up. Seven chose Play, four are known to have started playing, and two reached
> 15 seconds. One outcome is unknown. I’d investigate the wait between choosing Play and getting control.

If time runs short, choose **Save this visit**. Explain the actual outcome and switch to the sample.
A fast solution counts as a completion.

## 1:30–2:15 · Compare guesses

Open [AI predictions](https://michaelcrosato.github.io/my-first-tap/dashboard/#predictions). Show **Loading**, then **Garage**.
Point out the tap markers. Show [Volunteer practice](https://michaelcrosato.github.io/my-first-tap/dashboard/#volunteers)
without starting a real study.

> Both models saw the same loading screen. Out of 100 imagined visitors, Claude predicts 69 would wait.
> GPT predicts 81. Switch to the garage and both expect most people to tap. These are saved predictions.
> To check them, we ask consenting people where they would tap and what they expected.

## 2:15–3:00 · Test one change

Open [A/B testing](https://michaelcrosato.github.io/my-first-tap/dashboard/#split-test). Point to the two phone screenshots.
Show **Too early** under the made-up examples. Finish on [Give feedback](https://michaelcrosato.github.io/my-first-tap/dashboard/#feedback).

> In the live experiment, eligible new visitors who press Play get either the original menu or a direct
> start in the rainy cockpit. This simulator shows why we wait. We set the sample size in advance and
> check the outcome once both groups reach it and late counts have arrived. We also check 60 seconds and measure returns separately.
> What would you change about the first five seconds of your own game?

## Questions judges may ask

- **How do you tell a slow start from a slow game?** Open [Speed checks](https://michaelcrosato.github.io/my-first-tap/dashboard/#speed).
  Time the page, the Play button and the wait for control separately. Then watch the first 15 seconds of actual movement. A fast average can still hide a freeze. These lab checks suggest what to investigate. Only a live test can tell us whether a change helps players.
- **What if a game has no ad?** Open [Mock campaigns](https://michaelcrosato.github.io/my-first-tap/dashboard/#campaigns). Try a ferry ad and change builders while staying on the same step. Every menu and first move belongs to its selected build.
- **How would you shorten a wait?** In Speed checks, open the prebuilt asset calculator. On the older phone example, switch from 15 to 3 Mb/s. Show how the same file can now take longer to download than to build. If a long wait remains, try the optional loading hint. It ends the moment the game is ready.
- **How do you know why someone left?** The funnel tells us where. Predictions suggest explanations.
  Volunteers describe expectations. Random assignment tests whether a specific change helps.
- **Why 15 seconds?** It is a practical early checkpoint. Returning between 12 hours and seven days
  after first play is a separate measure. We have not established that one causes the other.
- **Can one tap count as 15 seconds?** A normal gap adds at most ten seconds. Holding a control is continuous
  input. A pause or hidden tab stops the clock.
- **Are the models competing?** The predictions page holds the screenshot fixed. Game builds changes
  the screenshot. Two-person practice demonstrates a difference in choices without ranking builders.
- **What about missing data?** For the made-up sample the measured share is 2 of 9 known, with 1 unknown.
  Across all 10 it could be 2 or 3. The detailed report includes uncertainty intervals.
- **What ships in the browser?** Plain JavaScript, public pictures, saved predictions and a made-up sample.
  The demo needs no model credentials. The team dashboard keeps practice separate from live counts.
- **What did you contribute?** I simplified the start flow, added a first-move practice clock path,
  fixed report recovery, and built the sample funnel and side-by-side AI comparison. I tested the
  dashboard in Chromium, Firefox and WebKit.
