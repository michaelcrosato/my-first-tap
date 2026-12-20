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

## Claude Fable · audited version f8802f7

The [original review set](https://github.com/michaelcrosato/my-first-tap/tree/e2e3931/reviews/2026-12-20) is available in Git history. The audit arrived after the first fixes. Each finding below was checked against the current code.

| Finding | Resolution |
| --- | --- |
| 1 | Lost signals can produce a misleading win or loss. Keep the original rule, and put the unknown rates, interval for their difference and worst-case outcome range next to the decision. Flag an imbalance, excessive loss or a reversal that is possible if missing outcomes differ. Comparing raw missing counts as a coin toss would ignore unequal enrollment. Investigate before acting. |
| 2 | A stored consent choice could make all visitors look returning. Keep the explicit site answer and the precise consent-key exception. Using only a newly installed script's own flag would incorrectly declare earlier visitors new. |
| 3 | A retained game input can now carry through the countdown. Clearing a menu, pause or focus loss still ends a hold. Grand Torque itself clears controls on reset. The key that chooses Start is a menu input and cannot count as an active move. |
| 4 and 8 | Size the 15-second comparison with everyone at the split, including unknowns as misses. The 60-second guard can also reject a change. Neither the nominal significance level nor planned power describes the combined rule. The private first-race calculation used a planning assumption with no estimated baseline. Its target is unchanged. |
| 5 | A late permission cannot establish the first action or how early an already usable button was ready. Leave those times unknown. If the script observes a blocked button become usable, it can still time that transition. Use known time bounds for the five-second question. |
| 6 | Reports already showed completion and replay when reported. Allow a short game to declare its first inapplicable mark in the command or details file, including a file of multiple visits. The practice puzzle has no fixed duration. A quick solution is still a finish. |
| 7 | The current check focuses the practice code box and verifies the exact value before scoring. A failure names the affected suite and the other suites still run. |
| 9 | Reopening can produce the original menu. Keep the assignment and report a later switch separately from a missed first launch. The counter only covers opens after its release. |
| 10 | Require an explicit player label on comparison plans. Reject differently labelled days, arms and marks too. |
| 11 | Measured visits alone cannot count the people who declined. Their page and unmeasured totals stay unknown without anonymous evidence. An explicit total can establish a genuine zero. |
| 12 | With the owner's approval, clarify the screen group, versions, browser storage and return interval. Clear expired notes on a later visible visit, old tab state after inactivity and stored measurement state on withdrawal. A page alone cannot count as returning. |
| 13 | The public practice scorer necessarily contains the targets it uses. The standalone volunteer page does not. For a new blind prediction, disable browsing and use fresh unpublished pictures and targets. |

**A check of the test rule.** We simulated 20,000 pairs of made-up groups of 2,402 visits each. Both groups had a 15% chance of reaching 15 seconds and a 7% chance of reaching 60 seconds. Reaching 60 always implied reaching 15. The 15-second interval alone excluded zero in 958 simulations (4.79%). Including the separate 60-second guard produced 467 keep and 857 drop decisions (6.62% together). At 15% versus 18% with the same 60-second chance, 15,925 of 20,000 trials kept the change. These results describe these settings only.
