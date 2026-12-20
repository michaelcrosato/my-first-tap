# Test First Tap with the team

[Open the dashboard](https://michaelcrosato.github.io/my-first-tap/dashboard/). Use the menu at the top left on a phone. Testing the dashboard and exchanging private feedback files require no login or 52in1 checkout. Keep this dashboard away from first-time volunteers until they finish the study.

See [dashboard feedback and retest steps](dashboard-feedback.md) for the first-time experience.

For a fresh teammate, run the [ten-second first look](first-look.md) before showing either game. For judging, use the [timed script and technical questions](judging.md).

## Start with two people

[Start the two-person ferry test](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds?game=ferry&pair=1) on one phone. It opens the handoff before showing either game.

1. Person 1 agrees to a practice turn. Tap where you would act, choose to wait or let five seconds pass. Person 2 should look away.
2. Pass the phone. Person 2 gets a separate turn on the second build. Both turns must finish before the choices appear together.
3. Compare the screens. Ask each other what you expected and what was difficult to find. Choose **Finish & clear**. Use **Give feedback** to record a note if useful. The two build names and scene labels are filled in under Steps.

On the results screen, enlarge either picture and hide the marker to read the control underneath. **Waited** means the person chose to wait. **Timed out** means the five seconds elapsed without a choice.

The first comparison is Claude Opus 5.5 xhigh and GPT-6.3 Astra xhigh, both called Ferry Go Rising. Your choices stay in memory until you close the test. They do not become volunteer records or enter the live split. A second round is useful for checking a change, but both people have now seen the screens.

## Switch games and builders

- [Ferry Go Rising](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds?game=ferry) has ten separate builds. Switch between the start menu, market rescue and tram crossing.
- [Grand Torque](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds?game=race) has eight builds. Look at both the garage and the driving views.
- [my-3D2dge](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds?game=engine) shows the v0.182.0 engine and standalone Emberdeep. The scenes represent different tasks. Compare their controls and clarity, without treating them as identical challenges. The standalone release has no published effort level.

On **Game builds**, choose A and B. The dropdowns show each version's builder or edition. Switching a build changes its screenshots, credit and game link together. Choosing the version on the other card swaps the two. Use **Copy comparison link** to reopen the same game, pair and scene. Tap a picture to enlarge it. **Two-person test** uses the pictures currently selected. On a phone, tap either picture to enlarge it and switch between A and B in the same space.

On **AI predictions**, the model buttons change who is guessing the next tap. Both predictors were given the very same Grand Torque pictures from the GPT-6.3 Astra persistent build. The picture stays fixed while the markers and explanation change. Use **Compare game builds** for a different game or builder.

## Follow a mock ad

Try [Ferry Go Rising](https://michaelcrosato.github.io/my-first-tap/dashboard/#campaigns?game=ferry) or [my-3D2dge](https://michaelcrosato.github.io/my-first-tap/dashboard/#campaigns?game=engine).
These examples are mock campaigns. They spend nothing and send no ad data.

1. Choose a build and tap **Play now** in its ad. On the landing page, see how quickly you can find Play.
2. Tap Play. Inspect the real menu screenshot, then choose **Show first move**. All four steps work with this repository alone. Only **Open game on 52in1** needs the public arcade.
3. Change the build while staying on the same step. In my-3D2dge compare **New Game** with the standalone Emberdeep edition. Look for the different control sizes and black borders.
4. Choose **Matches**, **Partly** or **Different**, then **Write a feedback note**. Save it to keep the build, step and choice. The choice alone lasts until you leave the preview.

## Check performance

[Open Speed checks](https://michaelcrosato.github.io/my-first-tap/dashboard/#speed), or choose **Check speed** in a campaign. Check the time before Play works, then the time from Play to control. The 15 bars start at the first move. Compare average speed with the longest gap. Select a row in **Compare builds** to see its exact picture and readings. Look under **All runs and test conditions** before drawing conclusions.

No accounts, game files or extra software are needed to inspect the recorded runs. To time the mock pages on your computer, use `npm run bench:pages` after the browser install below. See [the test targets and setup](speed.md). The most useful follow-up is to see if a flagged delay or stall is also visible on a real phone. Mention your device type, the build and the action in **Give feedback**.

For a quick rehearsal, select **Grand Torque** and open **Preview the loading hint**. Choose **Try the hint**, then practise steering with the buttons or arrow keys. The controls disappear as soon as loading finishes. Switch to a faster build and check that short waits receive no extra activity.

In **Build on the phone or download a prebuilt asset?**, change the connection from 15 to 3 Mb/s in the older-phone example. The time saving should turn into a cost. Restore 15 Mb/s and choose the faster phone example. The result should reflect that device's generation and unpacking times. All of these inputs are local to the calculator.

## A five-minute run

| Open | Try | Check |
| --- | --- | --- |
| [Play the demo](https://michaelcrosato.github.io/my-first-tap/dashboard/#night-lights) | Choose **Play with a report**. The puzzle opens immediately. Tap the same tile every second or two for 15 seconds. | The clock starts with a move. Choose **View my results** after saving or finishing. Pause, resume and try hiding the tab. Waiting in a menu or a hidden tab adds nothing. The clock waits for the next tap and counts at most ten seconds between taps. A held control counts until released. |
| [Your results](https://michaelcrosato.github.io/my-first-tap/dashboard/#report) | Switch between **My visit** and **Sample report**. Download your visit and open it with **Open file**. | Your visit stands alone. In the made-up sample, 2 of 10 reached 15 seconds, with 1 unknown. The detailed report uses 9 known outcomes. A file is read in the browser. |
| [Ad vs. game](https://michaelcrosato.github.io/my-first-tap/dashboard/#promise) | Follow the six pictures from ad to game. Change a verdict, write why and export JSON. | The ad shows a wet cockpit. The original first race is dry. Changing your review leaves the game unchanged. |
| [AI predictions](https://michaelcrosato.github.io/my-first-tap/dashboard/#predictions) | Switch Loading to Garage and compare both bars. Change the model below to inspect its markers. | Locations stay on the same parts of the picture when the screen changes size. Predictions are guesses, separate from people. |
| [Volunteer practice](https://michaelcrosato.github.io/my-first-tap/dashboard/#volunteers) | Open a practice test, consent only if eligible, stop and clear, then try a complete practice run. Wait on one screen and let another time out. | No code before agreeing. The picture disappears before questions. Paste the practice code in the dashboard to compare locally, then clear it. Team codes start with `PRACTICE1.` and leave out typed answers. The study importer rejects them. |
| [A/B testing](https://michaelcrosato.github.io/my-first-tap/dashboard/#split-test) | Set 15% and 20% relative improvement, then try the sample outcomes. | You need 2,402 visits per version in that example. Early and uneven splits give no decision. The examples have no connection to live counts. |
| [Give feedback](https://michaelcrosato.github.io/my-first-tap/dashboard/#feedback) | Add a note for a feature. Close the tab, reopen, change the status, export and import twice. | An existing note is updated once. Review different wording before replacing a saved note. An old export can restore a deleted note. |

For a short solved puzzle, tap tiles 1, 5 and 9 in order, counting from the top left. Check finish and replay separately. Use **Stop & clear** before another practice run. A private browser can forget your notes when closed.

## Check the live starts on a second phone

Open [A/B testing](https://michaelcrosato.github.io/my-first-tap/dashboard/#split-test) to see two phone screenshots of the GPT-6.3 Astra persistent build at the first steering prompt. Tap a picture for the full screen. Both pictures are included in this repository. The simulator starts on **Too early** with made-up visits.

Use **Preview A** and **Preview B** to play the two starts.
These open 52in1, which needs a connection. The two links keep the landing page identical and exclude the
visit from First Tap's experiment. Ordinary site activity can still count. Test the same browser and orientation.

1. [Preview A](https://52in1.com/grand-torque?lp=a&utm_content=grand-torque-pit-call&race=a). Choose Play. Look for the garage, then choose Drive. You should see the dry track from behind the car.
2. [Preview B](https://52in1.com/grand-torque?lp=a&utm_content=grand-torque-pit-call&race=b). Choose Play. Look for the wet starting grid, cockpit mirror and Pit button. Touch Steer to start.
3. In each run, try steering, pausing, switching tabs, resuming and returning to the title. Check that a later normal Drive still uses your own settings. If something breaks, use **Give feedback** on the dashboard. Mention A or B.

## Three-minute demonstration

- **First 30 seconds** — Show the original Grand Torque pictures in Overview. Point out the wet cockpit and the dry opening.
- **Next minute** — Play Night Lights and show one visit in the report. Pause and resume. Explain why a menu tap cannot start the clock.
- **Next 45 seconds** — Switch between the two predictions. Show the practice study and explain that only a consenting participant shares an answer.
- **Last 45 seconds** — Show the two opening choices and the early-result example. Finish on the feedback board. The experiment needs real visits before any claim about improvement.

## Share feedback

Use **Give feedback** from the screen you are testing. Include the browser, screen size, exact steps, what happened and what you expected. Avoid names, contact details, private links, visitor numbers, credentials and volunteer codes.

Choose **Export JSON** and share the file privately with your team lead. The lead opens **Give feedback → Import JSON** for each file, chooses Open, sets the priority filter to High, marks fixes, and exports a combined file. A teammate on another computer imports it to retest. There is no central database. Notes in localhost, the published dashboard and other browsers are separate.

When two copies of a note differ, check the wording before accepting an update. **Keep this browser’s note** preserves your local copy. **Use the file’s note** accepts the other copy. If only the new status is useful, keep your wording and take that status. **Cancel** leaves the whole file unapplied. Older imports are skipped. A newer status by itself updates automatically.

## Put feedback where the team can review it

**Save feedback** keeps the note in this browser. The repository cannot see those notes, and the public site does not upload them. Use the JSON exchange above for private review.

For a problem that can be described publicly, select **Report a public issue on GitHub** on the feedback page or [open the issue form](https://github.com/michaelcrosato/my-first-tap/issues/new?template=feedback.md). This opens GitHub without copying the note. Sign in to GitHub if you want to submit a public issue. Write a short example and submit it yourself. The team can also add sanitized observations to [the retest guide](dashboard-feedback.md) in a commit.

Keep names, keys, private links, volunteer codes and real visitor data out of the repository. If the issue involves a build comparison, include both build names, the selected scene and the order you tried them in.

Only people the owner chooses should get the [volunteer link](https://michaelcrosato.github.io/my-first-tap/). See the [invitation and retention instructions](volunteer.md). Opening a hosted page sends a normal page request to GitHub Pages. Feedback, imported reports and answers stay on the device unless you choose to share them.

## Run the same checks from the repository

Use Node 22.13 or later. Run `npm start` and open [the local dashboard](http://127.0.0.1:7300/). Stop it with Ctrl+C. `npm test` needs no install. An optional parity check runs if the sister checkout is available. The remaining checks use this repository alone.

For automated browser checks, run these in the project folder. Use `npx playwright install --with-deps` instead of the install line if your computer also needs Linux browser libraries.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run test:team
```

The dashboard carries the original pictures. Each image URL includes its build and file digest. The packaging step rejects missing files, duplicate images and changed bytes. Browser tests cycle through every image and check the model label and link after switching back. For an optional source audit, the site maintainer with a matching sibling 52in1 catalogue can run `node tools/verify-builds.mjs`. Team checks need only First Tap.

The tests start temporary loopback servers and use made-up visits. The last Chromium check plays a small local fixture without a countdown. For its full 60-second hold run `node test/browser/lab.mjs --full`. Screenshots and example downloads stay in `private/`. To rehearse the Pages build, run `npm run build:pages`. It writes a standalone study to `out/site/index.html` and a separate dashboard to `out/site/dashboard/`. Only listed public assets are included. Production adapters, ad account access and live player data are unnecessary for these checks.
