# Code review decisions · December 20

These checks use made-up visits and local games. Testers can run `npm test` and the
[team browser checks](team.md#run-the-same-checks-from-the-repository) with just this repository.
The site owner also checks the live installation separately. No live outcomes by version are needed to verify these fixes.

## Gemini · reviewed version f8802f7

Numbers refer to the original findings. The [screen reviews](ui-review.md) also cover the newer gallery and two-person test.

| Finding | What the check showed and what changed |
| --- | --- |
| 1 | A game could finish loading while hidden and lose its only control signal. Keep readiness after a measured Play. Count active time only after visible input. Check both clocks, including a pause before returning, withdrawal and a hidden landing with no earlier Play. |
| 2 | Midnight was too soon to freeze the final day. The site accepts its counters throughout the next UTC day. Preserve the original cohort, wait until that window closes, and check enrollment again in the final query. [Timing and files](measures.md). |
| 3 | The game name alone was a poor way to tell which clock was running. The timed race checks for active input. Other builds and game nights use the existing play in view. Exclude previews and time under the cards. Do not treat arbitrary builds as supporting the timed race. |
| 4 | Keep a missing link unknown in the descriptive report. A lost handoff can look just like an early exit. All assignments still count in the test, and missing marks count as misses in both versions for its decision. |
| 5 | Wrong image dimensions could clear a study in progress. Check each source against its declared dimensions before generating the test. |
| 6 | A flag written on this landing could make a first visit appear to be a return. Let a creator name those exact keys. Preserve an explicit answer when storage is blocked. Unknown stays unknown without an answer. See the [setup guide](start.md). |
| 7 | Missing play duration could erase independent marks. Preserve them, keep missing marks unknown and distinguish a measured zero. Without a timed arrival, do not infer a five-second wait. |
| 8 | A formatted answer could consume lines meant for later pictures. Read a complete JSON object, support pasted code blocks and stop on end of input without making up failures. |
| 9 | An early comparison occupied the final decision file. Now it prints progress and leaves the path free. A completed decision still cannot be overwritten. |
| 10 | Already fixed on main. A valid import survives a subsequent invalid file and a trip to another tab. Three browsers check this. |
| 11 | On Windows a line ending could change the practice script after its hash was calculated. Normalize actual CRLF bytes first and check the hash against the text the browser uses. |
| 12 | The versions compare a complete opening, as planned. Individual causes cannot be separated. After the decision, keep stages and wait times by assignment, way in, screen and landing version for follow-up questions only. No new decision rule or early look. |
| 13 | A game without a countdown or loading screen could stall the lab. Make those stages optional. Still require both on the original path, real phone rendering and a visible active input. Mixed runs with missing signals fail. |
| 14 | A private code could fail after wrapping in a message. Ignore whitespace in the encoded part. Keep the study, date, consent, format and practice checks. |
| 15 | The old instruction was already gone. The current picture lets you hide a marker by tapping it, then restore it from the list. Predictions use the same picture for both models. |
| 16 | The command now accepts JSONL and NDJSON, using the dashboard's file checks. |
| 17 | The site already ran a separate copy of the clock examples. Run the same public timelines on both implementations as well when the sibling checkout is present. |
| 18 | Reject impossible coverage, negative wait samples and inconsistent time summaries before rendering a report. |
| 19 | A focus change could consume the first action. Wait for keyboard activation, an edit or a real scroll. In particular, Space over a link does not follow it. |
| 20 | Share local image checks, the difference interval and the reader for current volunteer replies. Reject pictures linked outside the study folder. Keep private reports out of the public source tree. |

## Claude Opus · reviewed version f8802f7

| Finding | What the check showed and what changed |
| --- | --- |
| 1 | Two local reloads confirmed that the standard menu follows a first rain start. That is intentional for later opens. Keep the original assignment. Record a later switch once and report it separately from a wrong first start. Earlier switches cannot be reconstructed. |
| 2 | Hidden loading and readiness were addressed in the first review. A game end while hidden now also survives without adding hidden time. A detected consent withdrawal ends the observation even in another tab. Sites must still call stop in each tab when consent changes. |
| 3 | The final read now shows capped and uncapped marks separately by version. Only the predeclared capped marks decide the test. Contradictory signals make the affected gap unknown. |
| 4 | A game that really retains a held control through a countdown can now say so. Time starts at control. Retaining every touch through a pause or menu would count stale input. Grand Torque clears its controls on reset. Both clocks check a hold before and during a countdown, release and pause. |
| 5–6 | Keep an explicit first-visit answer when storage is blocked. Explain when measured visits contain no confirmed new arrivals. Late permission cannot establish the first visible time or earlier actions. Decide the five-second question only if the known limits settle it. |
| 7 | A lost return signal could block the whole follow-up. Keep the affected day and version in the totals, mark its returns unknown, name the affected groups, and withhold comparisons that would cover different days. Separately, verify that each source, screen and landing version can fit its own assignments before saving the decision. |
| 8 | A resting nonstandard axis could look held. Count standard sticks only. The site already used that restriction. |
| 9 | Tapping a marker now hides it. The checklist restores it. The dashboard scene selector, model choice, next-picture link, bars and full-screen route stay in sync. |
| 10 | A new note's receipt was already visible. Updates and deletion could still leave the message offscreen. Test the confirmation beside each action, including a change that filters the note away. |
| 11 | The earlier Firefox failure did not recur. Verify the whole code is present before scoring. The browser runner now finishes all suites and lists any failures together. |
| 12 | Accept wrapped codes. Require the complete code on its own to avoid silently choosing one answer from a longer message. |
| 13–14 | The shared file reader accepts arrays, NDJSON and a leading byte-order mark, and rejects an unrelated object. Unreported active duration still leaves marks unknown. |
| 15 | Instrumented single-page games now declare support at Play, even when the game area mounts later. A lost link to a separate game page remains unknown. |
| 16 | The first review already consolidated the two difference intervals. |

The dashboard also shows both original phone screens beside the matching [live preview links](team.md#check-the-live-starts-on-a-second-phone). The made-up simulator opens on **Too early** to avoid suggesting a live win.
