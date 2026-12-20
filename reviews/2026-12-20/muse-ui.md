# Muse Code (powered by Meta Muse Spark): UI review of First Tap

First Tap's screens are close to ready for what they are for. The volunteer flow reads clearly, the A/B verdicts decide in plain words, and made-up data is labeled wherever it appears. Fix first the silent wipe when a volunteer leaves the page mid-picture, then the creator report's advice on tiny samples, the dead last-step button, the missing tap confirmation, and the promise review's unsaved notes.

## Findings

### 1. A volunteer who leaves the page during a picture loses everything, and no screen warns them

- **Weight:** high
- **Where:** pictures/phone-02-volunteer-task.png and pictures/phone-03-volunteer-picture-1.png, whole screens
- **What happens:** A volunteer is on a timed picture when a call, notification, or screen lock hides the page. The test ends and every answer is cleared, so the volunteer sees pictures/phone-09-volunteer-closed.png ("This page has cleared your answers") with no code and must start over, against the invitation's "try this once".
- **Checked by:** The task screen says "You'll see 6 pictures, starting with the ad. You have five seconds for each one", "Each picture appears once. There are no right answers. Nothing opens when you tap", with no stay-on-page warning. The picture screen shows "Picture 1 of 6", "5 seconds", and "I'd wait", also with no warning. docs/volunteer.md states the behavior: "Hiding the page during a timed picture ends the test and clears it."
- **Change:** Add one line to the task screen: "Stay on this page during each picture. Leaving clears your answers."

### 2. The creator report recommends a change from 10 visits without saying the sample is small

- **Weight:** medium
- **Where:** pictures/phone-35-page-report-1.png, "What to try" box on the first screenful (same on desktop-35-page-report-1.png)
- **What happens:** A creator opens their first report with few visits. The first screen pairs "New visitors reaching 15s 22.2%" with "What to try: Three of ten new visitors never chose Play. Test a first screen that shows a ship in motion beside Play". Nothing on the screen says the sample is small, so the creator can rebuild their first screen on noise.
- **Checked by:** The pictured sample shows "2 of 9 known · 1 unknown" and "95% interval 6.3%–54.7% Possible 20%–30%" above the "What to try" box, with no wait-for-more-visits line. The dashboard's own My-visit report has the missing pattern: "Your practice visit only. One visit cannot establish a trend." docs/start.md keeps its "Wait for more visits before drawing conclusions" off the report.
- **Change:** Add the visit count and one wait-for-more-visits line beside "What to try".

### 3. The last-step button is dead until both questions are answered, with no hint

- **Weight:** medium
- **Where:** pictures/phone-07-volunteer-last.png, the "Show my code" button
- **What happens:** A volunteer reaches the last step and finds "Show my code" greyed out. Nothing says both radio groups are required, and the per-picture screens said "Skip any question", so a volunteer who answers one question or wants to skip taps a dead button and can stall at the last step.
- **Checked by:** The screen shows "Was the game what the ad showed?" with Yes, Partly, No, Unsure, "Had you seen the game before today?" with Yes, No, Unsure, the optional publish checkbox, and a grey "Show my code". Grey means disabled in this flow: pictures/phone-01-volunteer-consent.png uses the same grey for "See the task" before the checkbox is ticked.
- **Change:** Add "Answer both questions to get your code." above the button, or allow skipping.

### 4. The question screens never confirm what the volunteer just did

- **Weight:** medium
- **Where:** pictures/phone-04-volunteer-questions.png, whole screen
- **What happens:** A volunteer taps the picture, where "Nothing opens when you tap", and moves to questions. The screen never names what was saved, so a mistap becomes a wrong data point nobody can catch, since each picture appears once. The researcher then reads phantom taps as intent.
- **Checked by:** The screen shows "PICTURE 1 OF 6", "What stood out?", "What did you see?", "What did you expect to see and do after tapping the ad?", "What nearly stopped you, if anything?", and "Next picture". No line names the saved action.
- **Change:** Add one line naming what was saved: "You tapped the picture", "You chose to wait", or "Time ran out".

### 5. Promise review notes vanish if the reviewer leaves before exporting, and only a footer line warns them

- **Weight:** medium
- **Where:** pictures/phone-36-page-promise-3.png, last line (same on desktop-36-page-promise-2.png)
- **What happens:** A teammate marks verdicts and writes reasons across several handovers, then closes the tab or follows a link before Export JSON. All notes are gone, because the page keeps them in memory only. The single warning sits at the very bottom, far from the verdict controls.
- **Checked by:** The footer reads "Private review. Export your notes before leaving this page." docs/promise.md confirms: "The page keeps notes in memory and sends nothing" and "Export JSON before you leave." Feedback teaches the opposite habit with "Saved in this browser."
- **Change:** Repeat "Export JSON before leaving. Notes are not saved." at the top next to Export JSON, or keep promise notes in the browser like feedback.

### 6. The example game shows a playable-looking board above the choice the creator must make first

- **Weight:** medium
- **Where:** pictures/phone-40-example-start.png (same on desktop-40-example-start.png)
- **What happens:** A creator opens the example, where docs/start.md says to "Choose Use local counts" first. The screen leads with a full tile board identical to the playing screen and puts "Use local counts" and "Skip counting" as small links underneath, so first-time visitors tap tiles first and cannot tell whether anything counted. The dashboard demo already fixed this: its choice screen shows the choice with no board above it.
- **Checked by:** The start screen shows the board plus "Try local counts? This browser keeps stages and times. Nothing is sent." with the two links below it and no meter. docs/dashboard-feedback.md sets the rule: "No tiles should appear before the choice."
- **Change:** Hide or disable the tiles until the visitor chooses counting, matching the dashboard demo.

### 7. The "95% interval" appears with no plain-words meaning

- **Weight:** low
- **Where:** pictures/phone-35-page-report-1.png headline cards and pictures/phone-23-dashboard-split-3.png difference rows
- **What happens:** A non-statistician owner or creator meets "95% interval 6.3%–54.7%" and "95% interval +0.94 to +5.06" with no on-screen meaning. The A/B explainer names the chart parts ("The dot is the difference and the line is its 95% interval") but not what the range means, so readers may ignore the key uncertainty signal.
- **Checked by:** "Possible" is glossed on the next screenful ("The possible range counts unknown visits both ways"), which leaves the unexplained "95% interval" as the gap on the pictured screens.
- **Change:** Add one plain sentence where the first interval appears.

### 8. The same stop-and-wipe action has three names

- **Weight:** low
- **Where:** Volunteer header in pictures/phone-03-volunteer-picture-1.png ("Stop & clear") versus demo links in pictures/phone-13-dashboard-play-playing-2.png ("Clear and stop") and pictures/phone-08-volunteer-code.png ("Clear this page")
- **What happens:** A teammate moving between the volunteer flow, the demo, and the code screen meets the same stop-and-wipe idea under flipped or different names and must pause to check whether they differ.
- **Checked by:** "Stop & clear" sits top-right on every volunteer step, while the demo shows "Save this visit" next to "Clear and stop", and the code screen shows "Clear this page" under "Copy code".
- **Change:** Use one name everywhere.

### 9. The answer code is cut off mid-line in its box

- **Weight:** low
- **Where:** pictures/phone-08-volunteer-code.png, the "Your answer code" box
- **What happens:** A volunteer who copies the code by hand instead of using "Copy code" sees it clipped mid-line at the box edge and can miss the end, sending an incomplete code the importer rejects.
- **Checked by:** The box shows about four lines of the "FT1." code ending in clipped text at the bottom edge, with the "Copy code" button below it. docs/volunteer.md requires one complete code.
- **Change:** Size the box to show the whole code, or add "Copy it all, to the very end."

## Checked and fine

- Task screen names all three options (tap the picture, I'd wait, do nothing) before the first timed picture.
- Closed screen says answers were cleared, nothing was sent, and a copied code stays on the clipboard.
- Code screen says nothing was sent and tells the volunteer to send the code privately to the inviter.
- Consent screen gates on the 18-plus checkbox and states what is kept and for how long.
- Overview marks Night Lights as the playable start and Grand Torque as a screenshot review with numbered captions.
- Demo choice screen offers tracked versus untracked play and states the report comes with the tracked choice.
- Playing screen shows the progress meter, Pause, and Save/Clear; the 15-second screen confirms Practice saved with View my results.
- My-visit report warns that one practice visit cannot establish a trend.
- A/B verdicts decide in plain words with the reason attached (Keep it, Drop it, Too early, Uneven split).
- Made-up data is labeled where shown: the MADE-UP VISITS banner, the dashboard footer, and the report subtitle.
- Predictions pages say Predictions only and offer Hide markers over the numbered taps.
- Scorer page says codes are scored in the browser and never sent or saved, with PRACTICE1 and FT1 placeholders.
- Feedback asks for one checkable thing, keeps steps and expected result optional, and says to leave out private details and codes.
- Report intro explains solid bars, stripes, the possible range, and the unreliable rule.
- Example start says local counts stay in the browser and nothing is sent.
- README's path (Start your playtest, Play with a report, View my results) matches the dashboard buttons.

## Not checked

- Whether Stop and clear actions ask for confirmation, because static pictures cannot show dialogs.
- Copy, save, and export confirmations (Copy code, Save this visit, Export JSON), because dynamic feedback is not pictured.
- Question screens after waiting, timing out, or pictures 2 to 6, because only the picture-1 screen is pictured.
- The A/B screen after opening a real comparison file, and the Clear-loss and Close-result examples, because they are not pictured.
- Report screenfuls below 3 and collapsed explainers, because they are not pictured.
- Whether the example has Play or Start-puzzle steps between the pictured start and playing screens, because docs/start.md names them but no picture shows them.
- Tap-marker positions beyond the pictured predictions screens, because only the first screens are pictured.
- Touch-target sizes, low-vision readability, and keyboard or screen-reader behavior, because those need devices, not pictures.
