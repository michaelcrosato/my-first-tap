# Test First Tap with the team

[Open the dashboard](https://michaelcrosato.github.io/my-first-tap/dashboard/). Use the menu at the top left on a phone. Everything below works without a login or the 52in1 repository. Keep this dashboard away from first-time volunteers until they finish the study.

See [dashboard feedback and retest steps](dashboard-feedback.md) for the first-time experience.

## A five-minute run

| Open | Try | Check |
| --- | --- | --- |
| [Play the demo](https://michaelcrosato.github.io/my-first-tap/dashboard/#night-lights) | Choose **Play with a report**. The puzzle opens immediately. Tap the same tile every second or two for 15 seconds. | The clock starts with a move. Choose **View my results** after saving or finishing. Pause, resume and try hiding the tab. Waiting in a menu or a hidden tab adds nothing. The clock waits for the next tap and counts at most ten seconds between taps. A held control counts until released. |
| [Your results](https://michaelcrosato.github.io/my-first-tap/dashboard/#report) | Switch between **My visit** and **Sample report**. Download your visit and open it with **Open file**. | Your visit stands alone. In the made-up sample, 2 of 9 known visitors reached 15 seconds, with 1 unknown. A file is read in the browser. |
| [Ad vs. game](https://michaelcrosato.github.io/my-first-tap/dashboard/#promise) | Follow the six pictures from ad to game. Change a verdict, write why and export JSON. | The ad shows a wet cockpit. The original first race is dry. Changing your review leaves the game unchanged. |
| [AI predictions](https://michaelcrosato.github.io/my-first-tap/dashboard/#predictions) | Change picture and model. Hide and restore tap markers. | Locations stay on the same parts of the picture when the screen changes size. Predictions are guesses, separate from people. |
| [Volunteer practice](https://michaelcrosato.github.io/my-first-tap/dashboard/#volunteers) | Open a practice test, consent only if eligible, stop and clear, then try a complete practice run. Wait on one screen and let another time out. | No code before agreeing. The picture disappears before questions. Paste the practice code in the dashboard to compare locally, then clear it. Team codes start with `PRACTICE1.` and leave out typed answers. The study importer rejects them. |
| [A/B testing](https://michaelcrosato.github.io/my-first-tap/dashboard/#split-test) | Set 15% and 20% relative improvement, then try the sample outcomes. | You need 2,402 visits per version in that example. Early and uneven splits give no decision. The examples have no connection to live counts. |
| [Give feedback](https://michaelcrosato.github.io/my-first-tap/dashboard/#feedback) | Add a note for a feature. Close the tab, reopen, change the status, export and import twice. | An existing note is updated once. The newest saved version wins. An old export can restore a deleted note. |

For a short solved puzzle, tap tiles 1, 5 and 9 in order, counting from the top left. Check finish and replay separately. Use **Clear** before another practice run. A private browser can forget your notes when closed.

## Check the live starts on a second phone

Use the two preview buttons in [A/B testing](https://michaelcrosato.github.io/my-first-tap/dashboard/#split-test).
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

Choose **Export JSON** and share the file privately with your team lead. The lead opens **Give feedback → Import JSON** for each file, chooses Open, searches for High priority, marks fixes, and exports a combined file. A teammate on another computer imports it to retest. There is no central database. Notes in localhost, the published dashboard and other browsers are separate.

Only people the owner chooses should get the [volunteer link](https://michaelcrosato.github.io/my-first-tap/). See the [invitation and retention instructions](volunteer.md). Opening a hosted page sends a normal page request to GitHub Pages. Feedback, imported reports and answers stay on the device unless you choose to share them.

## Run the same checks from the repository

Use Node 22.13 or later. Run `npm start` and open [the local dashboard](http://127.0.0.1:7300/). Stop it with Ctrl+C. `npm test` needs no install. An optional parity check runs if the sister checkout is available. The remaining checks use this repository alone.

For automated browser checks, run these in the project folder. Use `npx playwright install --with-deps` instead of the install line if your computer also needs Linux browser libraries.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run test:team
```

The tests start temporary loopback servers and use made-up visits. Screenshots and example downloads stay in `private/`. To rehearse the Pages build, run `npm run build:pages`. It writes a standalone study to `out/site/index.html` and a separate dashboard to `out/site/dashboard/`. Only listed public assets are included. Production adapters, ad account access and live player data are unnecessary for these checks.
