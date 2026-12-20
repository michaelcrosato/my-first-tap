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

Save that as `private/study.json`. File names are relative to the study. Target rectangles are optional and private. Use a task that doesn't name a button. The tool warns about overlap. It asks for likely taps in original pixels, waiting and doing nothing. Those chances must sum to 100. Check `private/predictions.json` alongside your pictures.

```sh
node bin/first-tap.mjs predict private/study.json
node bin/first-tap.mjs predict private/study.json --model codex
node bin/first-tap.mjs predict private/study.json --all
node bin/first-tap.mjs predict private/study.json --paste
```

One signed-in Claude CLI runs by default. The two supported adapters are Claude and Codex. Repeat `--model` for several, e.g. `--model claude:claude-opus-5-5 --model codex:gpt-6.3-astra`. Use `--all` with both installed. Calls use the service you signed in to and count toward its allowance. Set `--out` to keep a separate copy. Keep only predictions you have permission to keep.

Each call starts fresh outside the project. Claude has only Read in restricted mode. Codex receives attachments with its shell, file viewer, plugins, apps, subagents and web search disabled. Each adapter first tries to read a planted answer one directory up. A failed isolation check stops that model. The question includes the ad, the current screen and elapsed time. It never includes where the right tap is, earlier replies, a file's original name or the study's private fields. A malformed answer is tried once more, then marked unknown.

For any other model use `--paste`. Open a new chat with no access to your files or other answers, attach only the pictures named in order, paste the printed question, then paste the reply as one JSON line. The tool marks manual isolation unverified. Predictions suggest questions. Compare them with consenting volunteers before drawing conclusions.
