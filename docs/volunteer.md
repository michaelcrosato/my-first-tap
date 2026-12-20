# Test the first tap on a phone

Use the same private [study file](predict.md) you gave the models. Only use pictures and words you may share. Give each version a different study id with letters, numbers, dashes or underscores. Fix your target rectangles, task, screens and predictions before inviting anyone.

```sh
node bin/first-tap.mjs test private/study.json --out private/try
```

The command checks every PNG or JPEG against the pixel sizes in the study before writing a page. Keep pictures in the study folder or a subfolder. A phone screenshot can contain twice as many pixels in each direction as its screen size suggests.

Open `private/try/index.html`. You can put this **one file** on a phone or a static host. It includes all the pictures. Check it before sharing. Keep the study, codes, reports and predictions private. A host may record requests for the page. The test itself makes no network requests and stores no answers on disk in the browser.

## A short invitation

> Have a few minutes and a phone? I'm testing the first minute of a game. If you're 18 or older and haven't seen the game before, please try this once. You'll see pictures and have five seconds to decide what to do on each one. You can stop at any time. If you'd like me to use your answers, send me the code privately at the end.

Invite five to eight people for early clues. For a share, aim for at least forty. Give each person just one version. The page shows the ad first, then one screen at a time. It removes each picture before asking questions. The person can tap, say they'd wait or do nothing. The page names the action on the next screen. All three written answers are optional. Both final choices are required. If in doubt, choose **Unsure**. Permission to quote is optional.

Each picture is the full image the models saw. A phone screenshot can end midway through a line because the page continues below that screen. The image itself cannot scroll. The wait button and timer sit outside it.

Stay on the page during each timed picture. Switching apps or hiding the tab then ends the test and clears the answers. **Stop & clear** does the same. After a stop, don't replay the pictures as a new first impression.

Choose **Copy full code** to copy every character. If clipboard access is blocked, the page selects the full code for the device’s Copy command. The code is readable. Send it only to the inviter, privately, if you want the answers used. Clearing the page cannot erase a copy from the clipboard.

## Bring one code back

```sh
node bin/first-tap.mjs add private/study.json
```

Paste one complete `FT1.` code into the terminal. Spaces and line breaks from copying are fine. Leave out email quote marks or other text. A dashboard practice code is separate and cannot be added here. Press Enter, then Ctrl+D on macOS or Linux. You can also pipe one code on standard input. Avoid putting codes in shell history. Codes are readable and contain the answers. Never publish them.

Open `private/volunteers.html`. The command reads `predictions.json` beside the study, if present. Supply `--predictions FILE` for another location. Repeat for each person. Refresh the report without adding a response with `node bin/first-tap.mjs add private/study.json --refresh`.

- The report shows everyone's replies. Only people who said they hadn't seen the game enter the comparison.
- Each model gets a score per screen for its most likely single action. A tie takes the first listed tap, then waiting, then doing nothing. Taps count together inside the same target. Elsewhere they need to be within 5% of the picture's shorter side. One tap inside and one outside a target never match.
- A missing or invalid prediction counts as unknown. The possible range includes both extremes for unknowns. Use people's own words to understand what they expected.
- Identical codes are rejected. There are no participant identifiers, so ask people to try once. A consent flag records what they agreed to. It cannot verify their age.

Keep `responses-STUDY_ID.jsonl`, codes and the private report only until you've made your report, at most 90 days. Import and refresh discard answers aged 90 days or more and rebuild the report. Nothing runs in the background. Delete private copies, including messages with codes, when done. Only quote people who explicitly agreed.

For a local three-browser check with Playwright, run `node test/browser/volunteer.mjs private/study.json`. It tries every screen with made-up answers, without adding any to your study.
