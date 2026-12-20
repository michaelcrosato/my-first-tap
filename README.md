# First Tap

**Help more new players get from the landing page to the first tap, and keep playing.**

Many visitors leave a game before they have played it. First Tap shows where they stop, suggests one change worth trying,
and tests that change on new visitors. Its main measure is the share of new visitors who reach **15 seconds of active
play**, and behind it, how many come back.

It is built for [52in1](https://52in1.com) first, an arcade of games made by AI, as a set of small parts. Each is meant to
be useful on its own to anyone who makes a game, a website or an app.

## Try the report

With Node 22.13 or later, run these commands from this folder. No install is needed.

```sh
node bin/first-tap.mjs report --example
node bin/first-tap.mjs size 15 20
```

Open `private/report.html` in a browser. The visits are made up. Two out of nine known new visitors reached
15 seconds. One more visitor has an unknown result. The second command sizes a test for a change from
15% to 18%. See [measures and comparisons](docs/measures.md) to bring your own visits or daily counts.
Keep real visits, pictures and reports in `private/`, which Git ignores.

## Try your own visit

Follow [Your first report](docs/start.md). It includes a small game, Night Lights. Run
`node examples/site/serve.mjs`, open the local address in a private window and follow the guide.
You can also [time a cold start on a phone](docs/lab.md), [get a prediction](docs/predict.md), or [make a volunteer test](docs/volunteer.md).

## What it looks at

- **What brought them.** Does the ad, post or link match the page, and does the game open on what it showed?
- **Landing page.** How soon can a visitor use it? Is Play their first action within five seconds? What do they do instead?
- **Launch.** How long from pressing Play to the game being loaded, to the first input, to having control?
- **Active play.** Who is still playing after 5, 15 and 60 seconds? Loading, menus, introductions, countdowns, pauses and
  hidden tabs don't count.
- **Coming back.** Who plays again within a week? This is counted apart from the rest.

What can't be measured is shown as unknown, never as zero.

## How it works

1. **Measure.** One small script for the page and the game, and automated runs for load times.
2. **Predict.** Show an AI model the same screen a new player sees, and ask where they would tap and what might stop them.
   One model is enough.
3. **Ask people.** Volunteers who agree to it tap on the same screen and say what they expected.
4. **Change one thing, and test it** on new visitors, at the same time as the original.

What players did, what volunteers said, automated runs and predictions are always kept apart.

## In this repository

- [PROMPT.md](PROMPT.md): the brief, and why the project exists
- [PLAN.md](PLAN.md): the measures, the steps, privacy and consent, decisions, and where things stand
- [CLAUDE.md](CLAUDE.md): how to work here, for people and for coding agents

`npm test` runs the checks (Node 22 or later, nothing to install).

[MIT licence](LICENSE) for the code. The Grand Torque pictures in the volunteer page belong to 52in1. They are included for this study only.
