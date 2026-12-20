# First Tap

**Help more new players get from the landing page to the first tap, and keep playing.**

Many visitors leave a game before they have played it. First Tap shows where they stop, suggests one change worth trying,
and tests that change on new visitors. Its main measure is the share of new visitors who reach **15 seconds of active
play**, and behind it, how many come back.

It is built for [52in1](https://52in1.com) first, an arcade of games made by AI, as a set of small parts. Each is meant to
be useful on its own to anyone who makes a game, a website or an app.

## Start here with the team

**[Open the team dashboard](https://michaelcrosato.github.io/my-first-tap/dashboard/)** in a browser.
No login or coding tools are needed.

- **Two people and one phone?** [Start the ferry test](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds?game=ferry&pair=1). Take a five-second turn each before comparing your choices.
- [Try the Ferry Go Rising mock ad](https://michaelcrosato.github.io/my-first-tap/dashboard/#campaigns?game=ferry) or [the my-3D2dge mock ad](https://michaelcrosato.github.io/my-first-tap/dashboard/#campaigns?game=engine). Follow it to a landing page, menu and first move. Switch builds at any step.
- [Check speed](https://michaelcrosato.github.io/my-first-tap/dashboard/#speed). See where loading takes too long or drawing stalls during 15 seconds of play. These are automated phone checks. [See how to repeat them](docs/speed.md).
- [Compare game builds](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds). Switch between the Opus 5.5 xhigh ferry and other builds, or explore [my-3D2dge](https://michaelcrosato.github.io/my-first-tap/dashboard/#builds?game=engine). Each build has its own screenshots and link.
- **To measure play time**, select **Start your playtest**, then **Play with a report**. Play Night Lights for 15 seconds and open **View my results**.

[How to test](docs/team.md) covers the rest of the dashboard.

Use **Give feedback** to record an issue, an idea or a comment. Notes stay in your browser.
Export JSON to give them to a teammate. Import their JSON to combine the notes. Keep those files private.
For optional public review, sign in to GitHub and [report a public issue](https://github.com/michaelcrosato/my-first-tap/issues/new?template=feedback.md) with a made-up example. [How to share feedback](docs/team.md#put-feedback-where-the-team-can-review-it).

For a first-time volunteer, use the [six-picture study](https://michaelcrosato.github.io/my-first-tap/)
on its own. The dashboard gives away the screens. The owner handles invitations.

To run the dashboard locally, use Node 22.13 or later in this repository and run `npm start`.
Open [localhost](http://127.0.0.1:7300/). No other checkout, keys, install or live service is needed.
Stop the server with Ctrl+C before starting the standalone example on the same port.

## Try the report

With Node 22.13 or later, run these commands from this folder. No install is needed.

```sh
node bin/first-tap.mjs report --example
node bin/first-tap.mjs size 15 20
```

Open `private/report.html` in a browser. The visits are made up. Two out of nine known new visitors reached
15 seconds. One more visitor has an unknown result. The second command sizes a test for a change from
15% to 18%. For sizing, use everyone at the split and count missing 15-second outcomes as misses.
The separate 60-second check can also rule out a change. See [measures and comparisons](docs/measures.md) to bring your own visits or daily counts.
Keep real visits, pictures and reports in `private/`, which Git ignores.

## Try your own visit

Follow [Your first report](docs/start.md). It includes a small game, Night Lights. Run
`node examples/site/serve.mjs`, open the local address in a private window and follow the guide.
You can [time a cold start](docs/lab.md), [check an ad against the game](docs/promise.md),
[ask a model](docs/predict.md), [review its taps](docs/prediction-report.md) and
[make a volunteer test](docs/volunteer.md).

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

`npm test` runs the checks (Node 22.13 or later, nothing to install).

[MIT licence](LICENSE) for the code. The 52in1 game screenshots and ad images are included for these reviews and tests. The code licence does not cover the artwork.
