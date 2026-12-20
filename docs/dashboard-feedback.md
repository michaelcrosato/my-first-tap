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
