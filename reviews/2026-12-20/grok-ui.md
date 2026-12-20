# Grok 4.7: UI review of First Tap

First Tap is not ready for an owner to keep or drop a change, or for a volunteer to finish on a phone with no help. The ranges called Possible read as settled values, the landing picture is cut off mid-sentence, and the example puzzle states two different rules while hiding the 15-second clock. Fix those before anyone acts on a screen.

## Findings

### 1. The narrow range called Possible reads as the settled result, and it is the number a decision would follow

- **Weight:** high
- **Where:** `desktop-35-page-report-1.png`, the three player cards and the "What to try" line. The same pairing is on `desktop-35-page-report-2.png` (Play usable, Play chosen, and the other rows), `phone-15-dashboard-results-2.png` (the 100% card), `desktop-38-page-scorer-3.png` (the Share and Possible columns), and `desktop-23-dashboard-split-2.png` (each Possible line under a 95% interval).
- **What happens:** A creator or owner reads the large share first. Under 22.2% the card says "95% interval 6.3%–54.7% Possible 20%–30%". Under Play usable, the row says "Possible 90%–90%" beside "95% interval 59.6%–98.2%". A one-visit result says "100%" with "Possible 100%–100%" beside "95% interval 20.7%–100%". The scorer says a model was "Right 1 of 1", "Share 100%", "Possible 100%–100%", beside "Interval 20.7%–100%". A miss says "Share 0%" and "Possible 0%–0%" beside "Interval 0%–79.3%". "What to try" then says "Three of ten new visitors never chose Play. Test a first screen that shows a ship in motion beside Play". Play chosen on the next screenful is 7 reached and 3 missed, and its 95% interval is 39.7%–89.2%. The owner keeps a change, or the creator changes the first screen, from the narrow range. The wide interval is the one that says the result is too weak to act on.
- **Checked by:** The hero and the suggestion are quoted above from `desktop-35-page-report-1.png`. The table under them says "The possible range counts unknown visits both ways." That sentence is below the hero, and a pair such as "Possible 90%–90%" or "Possible 100%–100%" still reads as a fixed value. The one-visit card on `phone-15-dashboard-results-2.png` also says "One visit cannot establish a trend" and then "Possible 100%–100%". The scorer table on `desktop-38-page-scorer-3.png` repeats the same pair for every screen.
- **Change:** On every share, give the 95% interval the same visual weight as the headline number whenever the two ranges disagree. Replace "Possible 20%–30%" with a plain line such as "If the 1 unknown visit counted as reached, this would be 30%. If it did not, 20%." Delete point ranges such as "90%–90%" and "100%–100%". On the suggestion, repeat the interval for the share the sentence uses, and keep the made-up label on that sentence.

### 2. The landing picture is cut off in the middle of a sentence

- **Weight:** high
- **Where:** `phone-05-volunteer-picture-2.png` and `desktop-05-volunteer-picture-2.png`, the bottom of picture 2 of 6.
- **What happens:** The volunteer has five seconds to tap where they would go. The picture ends on the cut line "My race froze. The". No scrollbar is visible. On the phone, that cut line sits on the same bottom edge as "I'd wait". The volunteer answers about a page they cannot see the end of, and a tap at the bottom of the phone picture can be taken as waiting. The owner then judges the landing page from that crop.
- **Checked by:** Both pictures show the landing page stopping at "My race froze. The". "Play Grand Torque free" is above the cut and can be read. Picture 1 (`desktop-03-volunteer-picture-1.png`) and picture 4 (`desktop-06-volunteer-picture-4.png`) fit, with "I'd wait" outside the picture.
- **Change:** Show the whole landing picture, or show a visible way to move within it, and keep "I'd wait" and "5 seconds" off the picture.

### 3. Leaving a timed picture is specified to wipe the test, and the picture does not say so

- **Weight:** high
- **Where:** `phone-03-volunteer-picture-1.png` and the same header on pictures 2 and 4. The behaviour is stated in `docs/volunteer.md`.
- **What happens:** A volunteer on a phone switches away during the five seconds, for a message or another app. The study instructions say "Hiding the page during a timed picture ends the test and clears it." The picture shows "Stop & clear", "5 seconds", and "I'd wait", and does not say that leaving the page ends the test. Their taps and answers are cleared. They cannot finish, and the closed screen only tells them afterwards.
- **Checked by:** The sentence above is in `docs/volunteer.md`, under "A short invitation". The consent screen says "Close the page to stop." The picture screens do not add that hiding the page clears the test. `phone-09-volunteer-closed.png` says "This page has cleared your answers. Nothing was sent."
- **Change:** On the timed picture, add one line: leaving this page, or hiding it, ends the test and clears the answers.

### 4. The same puzzle gives two rules for a tap

- **Weight:** high
- **Where:** `desktop-13-dashboard-play-playing-1.png`, the line under "Night Lights". `desktop-40-example-start.png` and `desktop-41-example-playing.png`, the line under "Night Lights". The phone copies match: `phone-13-dashboard-play-playing-1.png` and `phone-40-example-start.png`.
- **What happens:** A teammate or creator follows the sentence on the screen they opened. The dashboard says "Tap to flip a tile and its neighbours, except diagonals." The example game on its own says "Each tap flips a tile and its neighbours." They play different puzzles. They can fail to finish, or finish under the other rule, and the visit is then about a game they did not mean to play.
- **Checked by:** The two sentences are quoted above. Both screens are the same 3 by 3 board titled "Night Lights" and "First Tap example".
- **Change:** Use one sentence on both screens. Include whether diagonals flip.

### 5. The example game never shows the 15-second clock, including after it is solved

- **Weight:** high
- **Where:** `phone-41-example-playing.png`, `desktop-41-example-playing.png`, `phone-42-example-done.png`, and `desktop-42-example-done.png`. The creator steps are in `docs/start.md`.
- **What happens:** The creator opens the example, plays, and solves it. While playing, the screen shows the board, "Pause", "Save this visit", and "Clear and stop". There is no active-play time. When it is solved, the screen says "All nine are shining. Nice work!" and "Local counts only. Save once when you're done." It still does not show a time, and it does not say the visit was saved. `docs/start.md` tells them to watch for "15 seconds of active play reached" and then choose "Save this visit" once. They cannot tell whether they reached 15 seconds, or whether anything was saved.
- **Checked by:** The playing and solved screens are as quoted. The dashboard play screen does show the clock: `desktop-14-dashboard-play-15s-1.png` says "15 / 15 s", "15 seconds reached.", and "Practice saved" with "15.0 s".
- **Change:** On the example game, show the same active-play line as the dashboard, and when the mark is reached say that it was reached and whether the visit has been saved.

### 6. The last step looks blocked, and nothing says an answer is required

- **Weight:** medium
- **Where:** `phone-07-volunteer-last.png` and `desktop-07-volunteer-last.png`, the "Show my code" button.
- **What happens:** The volunteer reaches "How did it compare?" with neither question answered. "Show my code" is grey. The only control marked "Optional" is "It's OK to publish my words." The questions screen before this one says "Skip any question." A volunteer who skips, as that screen allowed, cannot get a code and is not told why.
- **Checked by:** Both last-step pictures show empty choices and a grey "Show my code". `phone-04-volunteer-questions.png` says "Short answers are fine. Skip any question." No picture shows the button after an answer is chosen.
- **Change:** Keep the button grey until both answers are chosen, and add one line on the grey button: "Choose an answer to both questions to see your code."

### 7. The answer code is cut off inside its box

- **Weight:** medium
- **Where:** `phone-08-volunteer-code.png` and `desktop-08-volunteer-code.png`, the box under "Your answer code".
- **What happens:** The volunteer is told "Your code contains your answers. Nothing has been sent. Copy it and send it privately". The last line of the code runs into the bottom edge of the box. A resize corner is the only sign that more text exists. Someone who selects the visible text sends an incomplete code. `docs/volunteer.md` says to paste one complete `FT1.` code, and that an incomplete or repeated code is rejected. The answers are then lost to the owner.
- **Checked by:** On both screens the code box clips its last line and shows a resize corner. "Copy code" is below the box. No picture shows the screen after Copy code is used.
- **Change:** Make the box tall enough to show the whole code, and when Copy code succeeds, say that the full code is on the clipboard.

### 8. The prediction for the ad says it was on screen for 0 seconds, and that there is no second picture

- **Weight:** medium
- **Where:** `desktop-37-page-predictions-2.png`, the line under the ad and the block "Does this picture match?". The same words are on `phone-37-page-predictions-2.png` and `phone-37-page-predictions-3.png`.
- **What happens:** The page says each model guesses what 100 new visitors would do in five seconds. Under the ad it says "1080 × 1080 pixels · On screen for 0 s". The owner can treat the guesses as applying to a picture nobody had time to see. The next block says "There is no second picture, so delivery cannot be judged". Picture 2, "2 · LANDING", is on that same screen. The owner can skip the check of whether the ad was delivered.
- **Checked by:** Both sentences are on `desktop-37-page-predictions-2.png`, and "2 · LANDING" begins immediately below the ad card. The five-second sentence is on `desktop-37-page-predictions-1.png`.
- **Change:** Replace "On screen for 0 s" with "Shown as it first appears", and replace "There is no second picture" with "This card is only the ad. Compare it with the landing picture below."

### 9. The tap markers cover the words the owner is comparing

- **Weight:** medium
- **Where:** `desktop-37-page-predictions-1.png`, the ad headline. `desktop-37-page-predictions-2.png`, the "English" control on the landing picture. The phone copies match.
- **What happens:** The default view places marker 4 on "Here comes the rain.", marker 8 on "Grand Torque", and marker 7 on "52in1". On the landing picture, marker 5 sits on "English". The owner cannot read the promise they opened the page to compare. "Hide markers" removes the numbers and the words return, so they cannot see the taps and the words together.
- **Checked by:** The covered words are visible around the markers on the two desktop pictures. The checkbox "Hide markers" is on both cards. `docs/prediction-report.md` says "Hide markers reveals anything the numbers cover."
- **Change:** Keep the markers off text and off labelled controls, or let a marker be hidden one at a time so the word under it can be read.

### 10. The clock explanation leaves out the ten-second limit between taps

- **Weight:** medium
- **Where:** `desktop-13-dashboard-play-playing-1.png`, "Why 15 seconds?", and `phone-15-dashboard-results-1.png`, the paragraph under the 15.1 s mark. The same words are in `docs/team.md` and `docs/start.md`.
- **What happens:** The screen says "Your first move starts the clock. Time updates on each move. Pauses and hidden tabs don't count." The team guide says "The clock waits for the next tap and counts at most ten seconds between taps." A teammate who waits twelve seconds between taps sees the meter add less than the time they spent, and can decide the clock is wrong. An owner reading a low 15-second share can treat thoughtful pauses as people leaving.
- **Checked by:** The screen sentences are on the two pictures named above. The ten-second sentence is in `docs/team.md` in the "Play the demo" row, and in `docs/start.md` under "Open your report".
- **Change:** Add the ten-second limit to the "Why 15 seconds?" card and to the results paragraph, in the same words as the guide.

### 11. The team check asks for menu time on a demo that has no menu

- **Weight:** medium
- **Where:** `desktop-31-dashboard-guide-1.png`, step 2. The visit it points at is `phone-15-dashboard-results-1.png`.
- **What happens:** Step 2 says "Check your visit. Menu time should be outside active play." The visit they just played says "The puzzle opens directly, so finding Play isn't measured." There is no menu on the Night Lights board. The teammate cannot do the check, and can write the visit down as failed.
- **Checked by:** Step 2 is quoted from the testing guide. The results sentence is on `phone-15-dashboard-results-1.png`. The playing screen lists Pause, Save this visit, and Clear and stop, and no menu.
- **Change:** Rewrite step 2 to the check this demo can show: after Pause, the active-play time stays still until Resume, and finding Play is not part of this visit.

### 12. The first line of the dashboard describes a different job

- **Weight:** medium
- **Where:** `phone-10-dashboard-overview-1.png` and `desktop-10-dashboard-overview-1.png`, the title.
- **What happens:** A teammate opens the dashboard. The largest line is "What keeps players engaged?" The line under it says where new players stop. The first action is a puzzle, "Aim for 15 seconds." In the first five seconds the product reads as an engagement tool plus a puzzle. They look in the report for time spent, and they walk past the ad-to-first-race path, which starts lower on the page.
- **Checked by:** The title and the Night Lights card are on the first screen of both sizes. `README.md` says the main measure is the share of new visitors who reach 15 seconds of active play.
- **Change:** Replace the title with the job in the readme, in one sentence: where new visitors stop before 15 seconds of active play, and one change tested at a time.

### 13. A second 15-second rate, from a different set of visits, sits under the test result with no heading

- **Weight:** medium
- **Where:** `desktop-23-dashboard-split-2.png` and `desktop-25-dashboard-split-guard.png`, the paragraph under the 60-second chart. The phone copy is `phone-23-dashboard-split-4.png`.
- **What happens:** The test result is on the screen: at 15 seconds, A is 15% (375 of 2,500) and B is 18% (450 of 2,500), and the banner says "Keep it" or "Drop it". Under the chart, with no heading, the page says "10.41% of known new arrivals reached 15 seconds · 825 of 7,926 known · 74 unknown." 375 plus 450 is 825, so the numerator matches the test, and the denominator is 7,926 rather than 5,000. An owner can quote 10.41% as the test result and drop a change the banner said to keep, or the reverse on the drop example.
- **Checked by:** The figures above are on `desktop-23-dashboard-split-2.png`. 825 divided by 7,926 is 10.41%, so the sentence matches its own denominator. It does not match A plus B. The chart caption above it is about "B minus A", and then this sentence follows with no separate title.
- **Change:** Put the 10.41% line under its own heading, "All new arrivals, not this test", and keep it off the test card.

### 14. The "too early" example tells the reader to wait for a day that the printed date says has closed

- **Weight:** medium
- **Where:** `phone-24-dashboard-split-early.png`, the "Too early" card.
- **What happens:** The card says "Wait for both groups to reach the fixed sample size and for the UTC day to close." The same card says "A · 1,200", "B · 1,180", "Target · 2,402 each", and "Through 2025-01-01 UTC". The groups are short of 2,402, so waiting for sample size is right. The date printed on the card is 1 January 2025, so the instruction to wait for that day to close points at a day that has already closed. The owner following the card waits for a date that cannot arrive, or treats the example as finished and reads a result the card is refusing to give.
- **Checked by:** The verdict, the counts, the target, and "Through 2025-01-01 UTC" are all on `phone-24-dashboard-split-early.png`. The same date is on the finished examples, including `desktop-23-dashboard-split-2.png`.
- **Change:** On this example, say "Both groups are still short of 2,402." If the day still matters, print an end date that is still open.

## Checked and fine

- Consent: "See the task" stays grey until "I'm 18 or older and I agree to take part" is checked, on `phone-01-volunteer-consent.png`.
- The task screen states 6 pictures, five seconds, tap, "I'd wait", or nothing, and that nothing opens, on `phone-02-volunteer-task.png`.
- Picture 1 and picture 4 fit on the phone and the desktop, and "I'd wait" sits outside the picture.
- After picture 1, empty answers are allowed: "Skip any question" and "Next picture" are both on `phone-04-volunteer-questions.png`.
- The code screen says nothing has been sent. The closed screen says the answers were cleared, nothing was sent, and a copied code can still be on the clipboard.
- "Play with a report" and "Play without tracking" are separate, and the card says nothing is sent, on `phone-12-dashboard-play-1.png`.
- After a counted demo visit, the 5-second and 15-second marks are checked and the 60-second mark is not, on `phone-17-dashboard-overview-after.png`. The desktop play screen says "Practice saved".
- The one-visit report says "One visit cannot establish a trend." "Players back in a week" on that visit is "Unknown" and "Unreliable", with "0 of 0 known · 1 unknown".
- Sample shares match the counts beside them: 2 of 9 is 22.2%, 4 of 9 is 44.4%, 1 of 3 is 33.3%, 7 of 10 is 70%, 6 of 9 is 66.7%, 5 of 9 is 55.6%, 3 of 9 is 33.3%, and 1 of 9 is 11.1%. "Three of ten never chose Play" matches Play chosen, 3 missed of 10. The week-return card is marked "Unreliable", and 1 unknown out of 4 is more than one in five, which is the rule printed on the report.
- Clear gain: 15% and 18% differ by 3 points, and the 60-second interval −0.98 to +1.94 crosses the zero tick. The banner says "Keep it" because the 15-second share rose and there is no clear loss at 60 seconds. Drop it: B at 60 seconds is 4% against A's 7.2%, the interval −4.49 to −1.93 is entirely on the loss side of zero, and the banner says "Drop it". Uneven split shows A 2,500 and B 3,000 and says not to decide. It does not show a winner.
- The planner's 15% and 20% relative lift is shown as 15% to 18%, and 2,402 per version is shown as 4,804 total. The power calculation itself was left to the statistics review.
- Ad versus game: the ad is the wet cockpit, handover 4 to 5 is marked broken, and the reason says Drive opens on a dry grid with no Pit button. The countdown picture is that dry grid. The page says to export notes before leaving.
- Ad prediction counts add to 100 (84, 7, and 9). Landing counts add to 100 (87, 4, and 9). The listed top tap matches "Most likely single choice".
- The scorer marks countdown and control as 0 of 1, where the guess is a tap and the observed action is "nothing" or a far-away tap. It marks boot as right, where both sides say wait. The printed rule says taps match within 5% of the shorter side. The ad pair, (540, 480) against (535, 480) on a 1080-pixel picture, falls inside that rule and is marked 1 of 1.
- Volunteer practice says the code is scored in the browser and is not sent or saved.
- Team feedback says notes are saved in this browser, and the guide says to export JSON to share them.

## Not checked

- Whether the "5 seconds" label counts down, and whether the picture advances when it ends. The team guide says to let one picture time out. The pictures are stills at "5 seconds".
- Whether hiding the page really clears the test. The guide says it does. The page was not operated.
- The questions after pictures 2, 3, 4, 5, and 6. Only the picture 1 questions are shown.
- Volunteer pictures 3, 5, and 6. They are not in `pictures/`.
- What the screen shows after Copy code, Save this visit, Save report, or Clear this page is tapped. Only the screens before those taps, and the cleared page, are shown.
- Whether the landing picture scrolls inside its frame. No scrollbar is visible. Scrolling was not tried.
- Creator report screenfuls not in the folder: phone report screenfuls 4 through 11, and desktop report screenfuls 4 through 6. The sentence "Play took a" is cut at the bottom of `desktop-35-page-report-3.png` because the next screenful is missing.
- Prediction screenfuls not in the folder: phone screenfuls 4 through 14, and desktop screenfuls 3 through 8.
- The "Clear loss" and "Close result" examples. Only their buttons are shown.
- Whether "Play" and "Start puzzle" appear after "Use local counts". `docs/start.md` names them. The three example pictures do not show them.
- The expanded text behind "How to read a comparison" and "How a match works". Both are collapsed in the pictures.
- The live 52in1 previews. No page outside this folder was opened.
