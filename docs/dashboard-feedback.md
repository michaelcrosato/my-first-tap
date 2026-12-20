# Dashboard feedback and retest guide

These observations come from reviewing the team demo. They describe interface problems, not live player behaviour.
The starting point was commit `2ccb7a2`. Use the latest dashboard for the retest. Use only made-up visits.

## High priority · Night Lights looked broken

The board invited taps before its controls worked. Choosing local counts still left two more start buttons.
The puzzle eventually worked and produced a report. The problem was knowing when it was ready.

**Retest** — Open Play the demo. No tiles should appear before the choice. Try both choices separately.
The very first tap on the top-left tile should change it and its neighbours. With a report, wait before moving
and check that time stays at zero. Without tracking, solve the puzzle and confirm that no new report appears.

## Orientation and results

The dashboard explained how to test before explaining what First Tap measures. The Grand Torque pictures
looked like a second playable game. It was hard to tell what to take away from the report.

**Retest** — Give a new tester the Overview without a walkthrough. After ten seconds, ask what First Tap does
and what they would try first. Ask them to distinguish the playable puzzle from the screenshot review.
After a counted game, ask what the 15-second mark means and whether they reached it. A quick solution
should be described as a completion even if it took less than 15 seconds. This comprehension check still
needs a fresh tester. Automated checks cannot answer it.

## Report recovery

In Chromium at 390 × 844 and 1440 × 900, a rejected file could replace a good report with “No visits yet”.

**Retest** — In Your results, download the example visits from Sample report. Open that JSONL file.
Then open a JSON file containing only `{}`. Look for the warning. Visit Overview and return to Your results.
The imported visits should still be visible. The original file should be untouched.

## For the next contributor

Run the [team checks](team.md) and inspect the dashboard on a phone and a desktop. The practice demo
uses the recorder’s optional `directStart` mode with `memoryOnly`. It opens at the puzzle, so landing-page
actions and Play discovery time are unknown. The standalone creator example still has a separate Play button.
Keep individual feedback exports, reports and volunteer codes private.

## Retest on 20 December 2026

Checked in Chromium, Firefox and WebKit with made-up data. The previous changes already delayed the board until the choice, removed the extra start buttons, explained the report and preserved it after an empty object was imported. The following retests cover problems found while checking that feedback.

| Try | What to check |
| --- | --- |
| Save before touching the board, then make two moves a second apart | The saved visit updates. The results button stays in place and the report no longer says no moves were made. |
| Solve quickly, open the report, then try a replay | The report records the finish even below 15 seconds. A voluntary replay gets a separate row. |
| Save and clear on a small phone | Both play choices return within view. |
| Open a valid report, then try an empty array, incomplete JSONL or inconsistent stage totals | Look for a warning. Navigating away and back still shows the valid report. |
| Swap builds and retry, then clear the comparison and choose Give feedback | The pictures, link and Steps field agree on which build you saw first. No tap positions carry over. |
| Save a low priority note that mentions xhigh, then filter by High | The low priority note stays out. The priority filter is separate from text search. |
| Save on a phone or change a status with a keyboard | The confirmation appears near Save. Focus stays on the status control while the note is still visible. |

The first-time comprehension question above still needs someone who has never used the dashboard. Keep any private responses outside the repository.

## Demo review after the build gallery

- **Overview.** The playable puzzle and the screenshot comparisons are separate. The introduction now
  mentions the AI comparison. Check whether a [fresh teammate](first-look.md) can explain the connection.
- **Sample report.** On a 390 × 844 phone the original summary asked where people stopped before showing
  any counts. Check the four rows against the made-up sample. Unknown outcomes have a striped segment.
  Switch to My visit and confirm the sample disappears.
- **AI predictions.** The old phone view required scrolling past the setup to find either model.
  On Loading, compare the predicted waits side by side. Switch to Garage. Both bars, the picture,
  and the full-screen link should change without scrolling the page away from the selector.
- **Game builds and practice.** Check Ferry Go Rising, Start menu, Claude Opus 5.5 xhigh first and
  GPT-6.3 Astra xhigh second. Verify the handoff conceals the first choice. Repeat after swapping.
  Automated passes only verify the mechanics. Human comprehension still needs the first-look session.
