# Muse Code (powered by Meta Muse Spark): UI review of the new screens of First Tap

The new builds and pair screens are not ready for phone comparison yet. The pair result warns that two turns cannot pick a winner. Fix first the engine scene mismatch, the phone side-by-side view, and the tiny pair result.

## Findings

### 1. Engine comparison shows two different scenes under the same view

- **Weight:** high
- **Where:** pictures/phone-54-builds-engine-1.png and pictures/phone-54-builds-engine-2.png, view tabs and captions (same on desktop-54-builds-engine-1.png and desktop-54-builds-engine-2.png)
- **What happens:** A teammate selects my-3D2dge, View 1, A my-3D2dge v0.182.0 and B Emberdeep. A shows Top-down yard. B shows Emberhold. The teammate compares different tasks as if they were the same scene. The owner could keep the wrong build.
- **Checked by:** Tabs read "View 1 View 2 View 3". A caption reads "Top-down yard". B caption reads "Emberdeep", "Claude Opus 5.5", "Emberhold". Bottom note reads "The engine and standalone Emberdeep have separate game pages." The note sits below both screenshots and does not say the views are not comparable.
- **Change:** Do not present engine and standalone as the same view. Label the tabs with their real scene names and add "Different scenes. Not directly comparable." at the top.

### 2. On the phone the two builds never appear together

- **Weight:** medium
- **Where:** pictures/phone-52-builds-ferry-1.png and pictures/phone-52-builds-ferry-2.png, A and B cards (same pattern on phone-53-builds-race-1.png, phone-53-builds-race-2.png, phone-54-builds-engine-1.png and phone-54-builds-engine-2.png)
- **What happens:** A teammate on a phone opens Game builds to see which build makes the first tap clearer. The first screenful shows only A. The teammate must scroll past a full screenshot and caption to reach B. The teammate cannot hold both in view and may misremember differences.
- **Checked by:** Phone first screenful ends on the A screenshot. Phone second screenful starts on the B card. Desktop-52-builds-ferry-1.png shows A and B side by side on one screen.
- **Change:** Add small side-by-side thumbnails at the top on narrow screens, or a control to flip between A and B without scrolling.

### 3. Pair result thumbnails are too small to show where the tap landed

- **Weight:** medium
- **Where:** pictures/phone-65-pair-compare.png, the two thumbnails under Compare first choices (same on desktop-65-pair-compare.png, larger but still fixed)
- **What happens:** Two people share one phone and finish their turns. The compare screen shows two tiny thumbnails side by side. The yellow "1" marker covers the lower menu. Menu text is unreadable. There is no enlarge control. The teammate cannot tell which button Person 1 tapped.
- **Checked by:** Thumbnails show "Ferry Go Rising" scenes at half phone width. The left thumbnail has a yellow "1" over the menu and boat area. Neither thumbnail has an expand icon. Builds pages show a fullscreen icon at the bottom right of each screenshot.
- **Change:** Make each compare thumbnail tappable to open the same zoom used on builds, with the tap marker shown larger.

### 4. After Person 1 acts, the handover does not say the choice was kept

- **Weight:** medium
- **Where:** pictures/phone-63-pair-person-2.png, whole screen (same on desktop-63-pair-person-2.png)
- **What happens:** Person 1 taps, chooses to wait, or lets time run out. The screen changes to "Pass to person 2". No line says Person 1's turn was recorded for the comparison. The box says "Nothing is saved or sent." Person 1 may think the choice was lost. The pair may redo the turn or distrust the compare screen.
- **Checked by:** The screen shows "Pass to person 2" and "Take turns without watching each other." The box reads "Each person sees a different build. Compare both choices here. Nothing is saved or sent. Stop at any time." There is no "Person 1 done" or "choice kept" line. This is the same missing-confirmation pattern as first-review finding 4, here with a blind-test constraint.
- **Change:** Add "Person 1's choice is kept for the comparison. Nothing leaves this phone." Keep the tap location hidden so Person 2 stays blind.

### 5. One Grand Torque build is captioned as a different game

- **Weight:** medium
- **Where:** pictures/phone-53-builds-race-2.png, B caption and screenshot title (same on desktop-53-builds-race-2.png)
- **What happens:** A teammate compares Grand Torque Garage builds. A caption reads "Grand Torque". B caption reads "Grand Tour de Torque". The screenshots read "GRAND TORQUE" and "GRAND TOUR DE TORQUE". The teammate may think the wrong game loaded and discard a valid comparison. The owner may ignore B.
- **Checked by:** The game selector reads "Grand Torque" with "8 builds" on desktop. The B dropdown reads "Claude Opus 5.5 · xhigh". The B caption reads "Grand Tour de Torque". The B screenshot shows "GRAND TOUR DE TORQUE by Opus 5.5 xhigh".
- **Change:** Keep both captions as "Grand Torque". Show "Grand Tour de Torque" as the build title inside the card with "This build renamed the game."

### 6. Compare label No action does not match the three choices offered

- **Weight:** low
- **Where:** pictures/phone-65-pair-compare.png, "Person 2 · No action" label (same on desktop-65-pair-compare.png)
- **What happens:** The start screens offer tap, choose to wait, or let five seconds pass. The compare screen shows "Tapped" and "No action". The reader cannot tell if Person 2 chose I'd wait or let time run out. The teammate may read a deliberate wait as a timeout.
- **Checked by:** Start text reads "Tap where you would act next, choose to wait, or let five seconds pass." Compare reads "Person 1 · Tapped" and "Person 2 · No action". Neither instruction phrase is called "No action".
- **Change:** Label the compare result with the same three words: Tapped, Waited, Timed out.

### 7. The two-person test has a different name on each screen

- **Weight:** low
- **Where:** desktop-51-dashboard-overview-1.png, phone-52-builds-ferry-1.png, phone-52-builds-ferry-2.png and phone-61-pair-person-1.png, entry buttons, link and header
- **What happens:** A teammate moves from Overview to builds to the pair flow. The same flow appears under different names. The teammate must pause to check if they are the same and may miss an entry.
- **Checked by:** Desktop Overview shows "Start a two-person test". Builds top shows "Test with a teammate". Builds bottom shows "How to test with two people". Pair header shows "Two-person practice". Same naming pattern as first-review finding 8.
- **Change:** Use one name everywhere, for example "Two-person test".

## Checked and fine

- Pair compare warns "They cannot tell you which build performs better", so two turns cannot drive a keep decision.
- Pass to person 2 shows no screenshot or tap, so Person 2 cannot see Person 1's choice.
- Pair turn headers name only Person 1 or Person 2 and "Where would you tap?", not the build.
- Ferry and Race builds explain "Choosing the other card's build swaps A and B. Both screenshots follow the selected scene."
- Enlarged screenshot names game, build and scene with Close and a dimmed background.
- Feedback link says "Opens a new tab. Your notes stay here. Submit only a summary you can share publicly."
- Feedback says "Saved in this browser" and "Leave out names, contact details, player IDs and private numbers."
- Overview footer says "The team demo uses sample visits. No live player counts or volunteer answers are published."
- Game builds shows "Test with a teammate" without scrolling on phone and desktop.
- Both pair turns show a countdown and an "I'd wait" button.

## Not checked

- What "Copy comparison link" confirms after tapping, because static pictures cannot show feedback.
- Whether hiding the page during a pair turn clears answers like the volunteer flow, because behavior is not pictured.
- What "Swap builds and retry" does with the current two choices, because the next screen is not pictured.
- Whether phone Overview has a two-person entry between the two screenfuls, because the splice gap hides that row.
- What the compare labels are for waited versus timed out, because only Tapped and No action are pictured.
- Whether "Open on 52in1" opens a new tab and keeps the comparison, because external navigation is not pictured.
- Touch target sizes, faint text, and keyboard or screen-reader behavior, because those need devices, not pictures.
