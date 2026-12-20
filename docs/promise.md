# Check a promise on a phone

Use four pictures you have permission to share. Start with the ad, post or link someone saw. Then follow its
actual address on a phone and capture the first page, the game opening and the first moment someone can act.
Keep menus or extra choices as additional pictures when they matter. [The lab](lab.md) can take pictures on a
trusted local copy. Check the game chose its phone settings.

Keep the pictures and this JSON together in `private/check/`. Replace the made-up names below with your own
and save the file as `audit.json`. File names are relative to that folder. A link to a picture outside
the folder is rejected. PNG, JPEG and WebP work. Write the review under `private/` or outside this repository.

```json
{
  "title": "The orchard game",
  "routes": [{
    "id": "orchard-post",
    "title": "Catch the pears",
    "channel": "Short video",
    "words": "Move the basket to catch the first pear.",
    "pictures": [
      { "file": "post.jpg" },
      { "file": "landing.png" },
      { "file": "boot.png" },
      { "file": "control.png" }
    ]
  }]
}
```

From the repository root, run

```sh
node bin/first-tap.mjs promise private/check/audit.json --out private/check/promise.html
```

Open the HTML file. Pick a pair of pictures, or tap either one in the close view to enlarge it.
For each handover, check the game and build, the moment, the look on this phone, the words and controls,
the maker and the next tap. Mark it **Kept**, **Partly kept** or **Broken** and write one sentence about
what you see. Give any break a test, a next idea or a suggestion for the owner. Show the owner both pictures
before changing a post. A mismatch is a lead. Ask players what they expected.

**Export JSON before you leave.** The page keeps notes in memory and sends nothing. It flags edits beside
the export button and under the fields. You can move between pairs and paths within the review. Export
before switching dashboard pages, reloading or closing the tab. Some browsers can ask before you leave,
but a phone can close the page without warning. Check that `review.json` downloaded and save it next to
`audit.json`. Rebuild the page with your notes by running

```sh
node bin/first-tap.mjs promise private/check/review.json
```

This writes `promise.html` beside the JSON by default. The HTML contains every picture and note and works
offline on another computer. Keep both files private unless you have permission to share everything in them.

## Recheck a new ad or build

Add a route with a different `id` and the pictures from the new path. Give each picture a `label` for a longer
sequence. Add `alternateFile` to a picture to check a second view with the same verdict. Use a separate route
if the judgment could differ. Optional route fields `url`, `source` and `notes` record the destination, evidence
and its limits. Each is shown as plain text. The tool never visits those addresses.

The export gives each adjacent pair one entry in `handovers`, with a `verdict` of `kept`, `partly kept` or
`broken` and a reason in `why`. A blank verdict is still open. Each path keeps `next` and `disposition`
(`none`, `test`, `lead` or `owner`). Remove the old handovers when you want a fresh look.
