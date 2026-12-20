# Screen review decisions · December 20

These are checks of the product, not claims about visitors. The two initial reviews used screenshots from `ce3b6a2`. The second MetaMuse pass used `7e55b44`. We tested their claims on the current dashboard and standalone pages. IDs below follow the numbered findings in the original reviews.

## Volunteer study

| Finding | What held up and what changed |
| --- | --- |
| MetaMuse 1, Grok 3 | Hiding a timed picture really does end the test. Warn on the task and the timed screen. Keep the wipe so a hidden or replayed picture cannot count as a first look. |
| Grok 2 | The lower edge cuts a line in the original phone viewport. The viewer shows every pixel of that screenshot. Scrolling the underlying game or replacing the picture would change the task. Explain the viewport, separate the timer and Wait from the picture, and test the edges. |
| MetaMuse 3, Grok 6 | The last two questions are required. Say so and keep Unsure available. The three text answers per picture are optional. |
| MetaMuse 4 | Confirm the recorded action on the question screen. Do not redisplay the picture or give away the intended target. |
| MetaMuse 8–9, Grok 7 | Use Stop & clear for withdrawal. Fit the code to the text and provide full-code copying, confirmation and a selection fallback. A clipboard copy is outside the page. |

The six original pictures, task, consent text and five-second limit remain the same. Team practice still uses separate codes. Check the [volunteer guide](volunteer.md).

## Reports and the game

| Finding | What held up and what changed |
| --- | --- |
| MetaMuse 2 and 7, Grok 1 | A small sample can have a wide 95% interval even if nothing is missing. Show that interval prominently, explain it before the results, and show the two missing-data cases only when there are unknowns. The example proposal now warns about the small sample. No test rule changed. |
| Grok 13–14 | Give all new arrivals their own section. State where assignment begins, the last closed day counted and how many more visits each group needs. A closed day alone never makes the sample large enough. |
| MetaMuse 6, Grok 4–5 | The standalone puzzle did show inert tiles, and its rule was unclear. Both versions always flipped the same horizontal and vertical neighbours. Hide the board until playable and use one rule. A message at 15 seconds already existed. Show elapsed active time as well and distinguish a completed puzzle from a downloaded file. |
| Grok 10–12 | Explain the ten-second cap on the demo and results, test a pause instead of a nonexistent direct-start menu, and open with the first-visit question. A fresh person still has to tell us what they understood. |

## Pictures and edited notes

| Finding | What held up and what changed |
| --- | --- |
| MetaMuse 5 | Unexported notes disappeared on navigation. Put export reminders near the controls and warn before leaving a changed review. Firefox also blocked a download in an embedded frame. Use the same-origin host for that download. No background saving. |
| Grok 8 | Zero means the instant a screen appears. The first question really showed only the ad. Explain that context, keep the model's actual comment available and link to the next picture. |
| Grok 9 | Markers can obscure words. Allow individual markers to be hidden and restored. Moving a dot away from its original pixel would misrepresent the prediction. |

## Game builds and the two-person test

| MetaMuse second pass | What held up and what changed |
| --- | --- |
| 1 and 5 | The engine and Emberdeep pictures depict different tasks. Name each scene and flag the difference before the pictures. The racing titles really differ by build. Preserve each source title and explain the shared family instead of renaming the Opus game. |
| 2 and 3 | Stacked builds on phones were hard to compare. Show the pair together, allow switching in the enlarged view, and let people enlarge either result with its marker. |
| 4, 6 and 7 | Confirm the first turn is held in memory without showing the choice to person two. Use Two-person test throughout. Distinguish Tapped, Waited and Timed out. |

Run `npm test` and the [team browser checks](team.md#run-the-same-checks-from-the-repository) to repeat the automated checks. Use the [human retest](dashboard-feedback.md) for comprehension.
