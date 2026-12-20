# See the predictions beside the pictures

After [asking for predictions](predict.md), run this from the First Tap folder.

```sh
node bin/first-tap.mjs predictions private/study.json
```

Open `private/predictions.html` in your browser. The command reads `predictions.json` beside the study. It makes no model calls. The page includes the pictures and answers and works offline. Keep it private, separate from the [volunteer page](volunteer.md).

If you saved the answers under a different name, give both paths.

```sh
node bin/first-tap.mjs predictions private/study.json --answers private/other.json --out private/other.html
```

Choose a picture, then a model. Tap a marker to read what it covers. Its checkbox in the list brings it back. **Hide markers** hides them all. The ad appears on its own in the first question. Later questions include the ad and one more picture. Each number matches a point in the list. The first coordinate counts pixels from the left and the second from the top of the original picture.

Each model imagines 100 new visitors in the first five seconds. **Tap** counts all the tap points together. **Wait** means choosing to wait. **Do nothing** means taking no action. The most likely single choice can be waiting even if the taps together add up to more. Missing or invalid answers are unknown.

Read what the model expected from the ad and what might slow someone down. Its confidence is its own estimate. [Compare it with volunteers](volunteer.md) to see how often the model was right.
