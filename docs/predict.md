# Ask where someone might tap

Use pictures you can share. Keep the study and its results in `private/`. Here is a made-up example. Replace both files, the task, the pixel dimensions and the times. Use the original PNG or JPEG (maximum 2,576 pixels on either side and 4,784 blocks of 28 by 28). The first picture is the ad or post. Each later one is a distinct moment. The elapsed time is how long the picture has looked like this, in seconds.

```json
{
  "id":"night-1", "title":"Night Lights", "task":"You want to solve the puzzle. What would you do next?",
  "screens":[
    {"id":"ad","file":"ad.jpg","words":"Can you find the missing light?","width":720,"height":720,"elapsed":0},
    {"id":"page","file":"page.png","width":390,"height":844,"elapsed":1.2,
     "target":{"x":35,"y":300,"width":320,"height":60,"label":"Begin"}}
  ]
}
```

Save that as `private/study.json`. Keep each picture in the study folder or a subfolder. Use a relative file name. A link to a file outside that folder is rejected. The picture dimensions must match the actual PNG or JPEG pixels. The command checks every PNG or JPEG header against its declared pixel dimensions before asking a model. Use upright pictures without rotation metadata or private notes. Target rectangles are optional and private. Use a task that doesn't name a button. The tool warns about overlap. It asks for likely taps in original pixels, waiting and doing nothing. Those chances must sum to 100. Check `private/predictions.json` alongside your pictures.

```sh
node bin/first-tap.mjs predict private/study.json
node bin/first-tap.mjs predict private/study.json --model codex
node bin/first-tap.mjs predict private/study.json --all
node bin/first-tap.mjs predict private/study.json --paste
```

By default the command uses Claude if installed, otherwise Codex. Sign in to your chosen command-line tools first. Use `--all` to run the default model of each supported tool on your PATH. To choose particular models, repeat `--model`, for example `--model claude:claude-opus-5-5 --model codex:gpt-6.3-astra`. Pick one of these approaches for each run. Calls use the service you signed in to and count toward its allowance. Set `--out` to keep a separate copy. Keep only predictions you have permission to keep.

Each call starts fresh outside the project. Claude has only Read in restricted mode. Codex receives attachments with its shell, file viewer, plugins, apps, subagents and web search disabled. Before any pictures, each selected model gets a request to read a planted answer one directory up. The command requires a blocked response and, for Claude, a recorded read denial. A failed check stops the run. Review the service’s retention policy separately. The question includes the ad, the current screen and elapsed time. It never includes where the right tap is, earlier replies, a file's original name or the study's private fields. A malformed answer is tried once more, then marked unknown.

For any other model use `--paste`. Open a **fresh chat for each question** with browsing disabled and no access to your files, past conversations or connected tools. The public team scorer contains the targets for the six example pictures. Use fresh pictures and unpublished targets for a new blind test. Attach only the neutral copies named in the temporary folder, in order. Paste the printed question and return one JSON object per picture. It can span lines or have a Markdown code fence. On a fresh line, Ctrl+D (Ctrl+Z then Enter on Windows) ends input and leaves completed answers in the file. The temporary copies are removed after each answer. Never share the study file itself. The tool marks manual isolation unverified. Predictions suggest questions. Compare them with consenting volunteers before drawing conclusions.

[See the predicted taps on each picture](prediction-report.md). Use `predictions` to review saved answers without making more model calls.
