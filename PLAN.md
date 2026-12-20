# First Tap: the plan

Written 2026-12-20 from [PROMPT.md](PROMPT.md), the owner's brief. The brief says why. This file says what to build and in
what order. [CLAUDE.md](CLAUDE.md) says how to work here. Where things stand is in the [ledger](#ledger).

**Using it.** Take the steps in the ledger's order. Each says what to build, when it is done and how to show it. The plan
fixes results, not methods: when something better turns up, use it and change the plan in the same commit, with a line
under [Decisions](#decisions). When the rest of a step needs the owner, volunteers or time, finish everything else, mark
it *handed over*, write what it needs and the exact next command under [Waiting](#waiting), and go on.

[What success looks like](#what-success-looks-like) · [What we know already](#what-we-know-already) ·
[The measures](#the-measures) · [The parts](#the-parts) · [The steps](#the-steps) ·
[What to try](#what-to-try) · [Privacy and consent](#privacy-and-consent) · [Decisions](#decisions) ·
[What could mislead us](#what-could-mislead-us) · [Ledger](#ledger) · [Waiting](#waiting) · [Sources](#sources)

## What success looks like

First Tap is mostly for [52in1](https://52in1.com): more of its new players start playing, keep playing and come back.
It is a set of small parts that lean on what 52in1 already has. Each part is meant to be useful to another creator on
its own.

**The main measure: of the new visitors who saw the landing page, the share who reach 15 seconds of active play.** The
longer-term one is 60 seconds.

**Behind both: the share of new players who come back**, between 12 hours and 7 days after their first play. Nothing shows
yet that reaching 15 seconds brings people back. First Tap measures the two apart and finds out.

It gives a creator three things:

1. **Where new visitors stop**, step by step from arrival to 60 seconds, with what isn't known shown as unknown.
2. **One change worth trying**, with the evidence for it.
3. **A fair test** of that change on new visitors.

The plan is finished when 52in1 has all three, with its first test running on live visitors, and another creator can get
there from the README alone.

## What we know already

- **52in1 counts part of the path.** It has each landing page's visits and presses of Play, the time from Play to the
  game's page loading, the first input and control (where the game says so), and how long a game was open. It doesn't
  know whether a page was seen, what people do instead of pressing Play, or how long they actively played.
- **Its numbers are private.** The first reading is in `private/52in1/baseline.md` on the owner's machine, with leads
  for the first change and where everything is in 52in1's code. Read it before steps 2, 3 and 6. If it isn't there, step
  2 makes a new one.
- **Two sets of automated results exist.** My Game Matrix measures frame rate, pauses and the first visible frame on
  desktop graphics cards. 52in1 times games on a stand-in for an older iPad. Neither measures time to control.
- **A request is not a visitor.** Ad platforms' own systems fetch landing pages with ordinary browser names. Only a page
  that was on someone's screen counts as an arrival.
- **Game portals already have the signal we need.** CrazyGames asks games to call `gameplayStart` when play starts or
  resumes and `gameplayStop` at every break, with `loadingStart` and `loadingStop` around loading. Poki's kit has the
  same idea. First Tap takes these as they are, so a game built for a portal needs no new code.
- **Models find the obvious button and miss how people differ.** In a 2026 study of 45 tasks with 3,431 people, a
  model's first choice matched people's in 71% of tasks, yet its spread of clicks differed significantly from theirs in
  53%. It favoured labels that shared words with the task. So a prediction is a lead to check, never a stand-in for
  players, and the task never uses the button's own words.
- **The question works.** On 2026-12-20 Claude Opus 5.5 and GPT-6.3 Astra each got a phone screenshot in an empty folder
  and put the tap on the intended button every time, in the picture's own pixels. Their lists of what might stop people
  were the useful part: both noticed a start button that worked beside a loading bar that said 76%.
- **Ad advice carries over in part.** Meta says the first three to five seconds decide whether people keep watching,
  asks for a clear call to action that matches its button, and notes that many watch without sound. Google's advice is
  to win attention early, show the product from the start, keep the message simple and say what to do next. It names no
  number of seconds. The 5, 15 and 60 second marks are First Tap's own.

## The measures

### Stages

| Stage | Reached when | Not enough |
| --- | --- | --- |
| Arrived | the landing page is on the visitor's screen | a request, a preload, a tab never looked at |
| Usable | Play is drawn, on the screen, uncovered, and the page answers | the page's load event |
| First action | the first tap, click, key press or scroll, kept as Play, another control, an empty spot, a scroll or none | |
| Play chosen | Play is pressed | |
| Loaded | the game says its loading is over, or its first screen answers | the frame's load event |
| First input | the player's first real input inside the game | an input made by the page itself |
| Control | the game says the player can act | a start signal sent during a demo |
| Active play | the player's first input once they have control; the clock starts | a tap in a menu |
| 5, 15 and 60 seconds | the clock passes each mark | |

A visitor *found Play* if Play was their first action within five seconds of arriving. A visit with no tap is a result
too, and is counted as one.

### The clock

- It runs while the game is on the screen, the player has control and the player is acting.
- It stops for loading, menus, introductions, countdowns, pauses and a hidden tab.
- A gap between inputs adds at most 10 seconds. Holding a key, button or finger down is acting the whole time. So one tap
  and a forgotten tab can never reach 15 seconds. A slow, thinking game can set a longer gap, and its report says so.
- Marks are counted as they are passed, never worked out at the end, so a closed tab loses nothing.
- A game made to end sooner than a mark reports how many finished it and how many chose to play again. It is never
  stretched to reach a mark.

### Unknown

Every stage of every visit is *reached*, *not reached* or *unknown*. It is unknown when the game sends no signal for it,
when the end of the visit never arrived, when the visitor didn't allow measuring, or when the landing page and the game
couldn't be joined. A later stage reached means the earlier ones were.

### Numbers

- A share comes with its 95% interval, the number of visits behind it and the number unknown.
- Beside it stands the lowest and highest it could be if every unknown went one way. When more than one visit in five is
  unknown, the report says the share isn't reliable yet.
- The report gives the share of visitors who reach each stage, and the share of *players* (those who started active play)
  who reach 5, 15 and 60 seconds.
- Waits are given as the median and the time by which three quarters got there.
- The main share is of new visitors. Return visits are counted apart, and a visit that could be either is unknown.
- *Came back* means a new player started another play between 12 hours and 7 days after the first. Twelve hours, so that
  an evening that runs past midnight isn't a return.

### Four kinds of evidence, never added together

**Players** (what visitors did), **volunteers** (what people who agreed to a test did and said), **automated runs** and
**predictions**. Each has its own part of the report. The code refuses to add one to another.

## The parts

Each is small, and leans on something that exists.

| Part | What it does | Leans on | Where |
| --- | --- | --- | --- |
| Measures | stages, clock, unknowns, shares, test sizes: plain functions with no browser in them | | `src/` |
| Report | one page: where people stop, what isn't known, who comes back, what to try | | `src/report.js` |
| 52in1's numbers | turns what 52in1 counts into First Tap's counts | its landing pages' split test, its timer from Play to control, its record of plays | `adapters/52in1/` |
| Automated runs | opens the path cold, again and again, on phone and desktop settings | 52in1's load times, My Game Matrix's results | `src/lab.js` |
| Predictions | asks one model, or several, where a new player would tap | the `claude` command, other models' if installed | `src/predict.js`, `src/question.md` |
| Volunteer test | asks for consent, shows a screen, records a tap and two answers | | `volunteer/` |
| Recorder | one script for someone else's landing page and game | portals' signals | `first-tap.js` |
| Command | `node bin/first-tap.mjs report · size · compare · lab · predict · test · add` | | `bin/` |

One small file describes a site: its landing page, which control is Play, how its game says play has started, and the task
put to models and volunteers. Visits are kept one per line and turned into counts. Every report and comparison reads
counts, so a site that keeps only daily totals, as 52in1 does, works the same way. An app can write the same lines itself.

## The steps

52in1 comes first, and its live counting early, because the results need days to build up.

### 1. The measures and the report

**Build** the stages, clock, unknowns, counts and statistics, the report, and the `report`, `size` and `compare`
commands. Put the clock's rules in `test/vectors/clock.json`: timelines of events with the seconds and marks they should
give. 52in1's own code will have to pass the same file. Make up a small set of visits to show the report, and label it as
made up.

**Done when**
- the report on the made-up visits shows the main share, every stage with reached, not reached and unknown, the marks
  after play starts, the waits, and automated runs apart from players;
- the timelines cover loading, a menu, an introduction, a countdown, a pause, a hidden tab, a long gap, a held key,
  resuming, a game with no signal and a game that ends before 15 seconds;
- adding two kinds of evidence together fails with a plain message;
- `size` agrees with this table (visits for each version; a 1 in 20 chance of a false result, 4 in 5 of finding a real
  one):

| Share now | 10% better | 20% better | 30% better |
| --- | --- | --- | --- |
| 10% | 14,751 | 3,841 | 1,774 |
| 15% | 9,257 | 2,402 | 1,106 |
| 20% | 6,510 | 1,683 | 772 |
| 30% | 3,763 | 963 | 437 |
| 50% | 1,565 | 388 | 170 |

**Show it:** `npm test`, the report looked at on a phone-sized and a desktop screen.

### 2. 52in1's baseline

**Build** the adapter. It reads 52in1's counts through 52in1's own scripts, changes nothing there, and writes to
`private/52in1/`. Bring in the automated results from 52in1 and My Game Matrix as automated runs.

Add who comes back, from the plays 52in1 already records. `private/52in1/returns.sql` is the query. A play's length can
arrive days late, so use only lengths that were known before the return.

**Done when** one command makes the private report for each landing page and the game it opens, its counts equal what
`scripts/landing.mjs` and `scripts/launch-times.mjs` print for the same days, the share who come back is there with its
interval, and the stages 52in1 can't see yet say unknown.

**Show it:** the two sets of counts side by side in chat.

### 3. 52in1 counts the rest

**Build**, in `../52in1` and by its CLAUDE.md, for its ads' landing pages and the games they open:
- arrivals as pages seen, the time until Play is usable, and the first action;
- 5, 15 and 60 seconds of active play, each counted as it is passed, by game and by landing page version;
- whether it is the browser's first visit, and who comes back, by landing page version;
- the furthest mark reached, on the record 52in1 already keeps of each play. Totals alone can't show whether people who
  get further come back;
- a signal for a pause beside the start signal games already send, in the games the landing pages open.

It follows 52in1's own rules for measuring: only where the visitor allows it, daily totals with no ids, kept 90 days. The
mark on a play's record is the one thing that isn't a total. Its clock passes `test/vectors/clock.json`. Its privacy page
gets the sentences in [Privacy and consent](#privacy-and-consent) in the same release, which needs the owner's yes.

**Done when** it is live, counts from real visits come in, the private report shows the whole path for the busiest landing
page, the game opens no slower than before, and 52in1's tests pass. Without the owner's yes, it is built, tested and ready
to push: hand it over.

**Show it:** the live counts after the release, and a visit checked by hand in a sandboxed browser.

### 4. Automated runs

**Build** `lab`: cold starts on a phone setting and a desktop setting, five of each, timing every stage and taking a
picture at each. The site's file says what to press. Playwright is the one development dependency. Results name the
machine, browser and settings. `private/52in1/2026-12-20/walk.mjs` is a first version that did one path by hand.

**Done when** a local copy of 52in1's busiest path and a small made-up game give repeatable times with their spread
shown, and the report puts them beside the players' waits without mixing them. It never opens 52in1.com or a game a
creator uploaded.

**Show it:** the two tables, and the pictures looked at.

### 5. Predictions

**Build** `predict`. It asks one model by default and several or all of those installed when the creator says so. Each
gets the same picture, task and questions, from an empty folder that holds only the picture, so it can't find the intended
action or another model's answer. `--paste` prints the question for any chat and takes the reply back. The questions:
where would a new player tap first and how likely is it, where else, how likely is no tap in five seconds, what might stop
or delay them, how certain are you and what are you least sure of.

Taps come back in the picture's pixels. Send it at a size the model won't shrink (for Claude 4.7 and later, at most 2,576
pixels on the long side and 4,784 blocks of 28 x 28). The command that worked on 2026-12-20, for about four cents at list
price:

```sh
claude -p "$QUESTION" --model claude-opus-5-5 --safe-mode --strict-mcp-config --tools Read --allowedTools Read \
  --system-prompt "$ROLE" --no-session-persistence --json-schema "$SCHEMA" --output-format json < /dev/null
```

Keep `--strict-mcp-config`: without it, every connected tool's description was sent along, at about fifty times the
cost. Codex takes the same question with `-i picture.png --output-schema schema.json`.

**Done when** the screens on 52in1's busiest path have predictions, a test proves the intended action is in nothing a
model receives, a task that uses the button's words gets a warning, an answer that can't be read is asked for once more
and then marked unknown, and the report scores each model against the plain guess *the biggest button*.

**Show it:** the report's predictions beside the pictures.

### 6. One change, tested on new visitors

**Choose** the stage that loses the most people and that one change could fix, from steps 2 to 5. Write down the
evidence, what would prove the idea wrong and what could get worse, in `private/52in1/`.

**Build** it in `../52in1` as a test of its own: versions dealt at random, at the same time, apart from any test the
landing page already runs. Count from the first point where the two versions differ, and report the main share as well.
Fix the number of visits with `size` before it starts. A change inside a game needs the owner's word. Without it, take
the best lead on 52in1's side.

**Read** it with `compare`, once, at that number. It says *keep it*, *drop it*, *no clear difference* or *too early*. It
also checks 5 and 60 seconds and, a week later, who came back. It refuses to judge when the versions got clearly uneven
numbers of visitors or differ in how much is unknown.

**Done when** both versions are live and checked by hand on a phone-sized screen, counts arrive for each, and
[Waiting](#waiting) has the date it should be ready and the command that reads it.

**Show it:** the first counts for both versions.

### 7. The volunteer test

**Build** `test`: a page that says what is kept, asks for consent, then shows one screen at a time. What is this? What
would you do first? It takes the tap, asks what they expected to happen, and lets them play for a minute where there is a
game to play. A volunteer sees a screen once, in one version. Run it on the creator's own device, or share it as a plain
page: the volunteer sees their answers as a code and sends it themselves, so there is no server and nothing leaves
without them. `add` brings a code in.

Five to eight people are enough to find problems. Forty put a number on it, give or take 15 points.

**Done when** a scripted volunteer finishes it at phone size in three browsers, nothing is kept before they agree or after
they stop, the report shows their taps beside the predictions, and a page for 52in1's busiest path is ready to share with
a short invitation. Who to invite is the owner's to decide.

**Show it:** the page looked at on a phone-sized screen, and its link if the owner has said yes to publishing it.

### 8. For other creators

Keep this step small. 52in1 doesn't wait for it.

**Build** `first-tap.js`, the same measures for a site that has none. The creator marks Play and the script does the rest,
whether the game is on the same page, the next page in the tab or in a frame from another address. It takes signals from
`firstTap.control()` and `firstTap.pause()`, from CrazyGames' and Poki's calls, and from 52in1's. It listens for input
itself, because the browser's own first-input report is too new to rely on. It sends one small summary to the address the
creator gives, as the page goes out of view. With no address it sends nothing. It can wait for the visitor's consent
before doing anything.

**Write** `docs/start.md`: from nothing to a first report in about fifteen minutes, with the signals, consent, how to read
the report, and what *active use* means for a website or an app.

**Done when**
- a scripted visitor on a small example, in Chromium, Firefox and WebKit, gives exactly the expected visit for: playing,
  no tap, an empty spot, leaving while it loads, stopping at the menu, a pause, a hidden tab and a game with no signal;
- the script keeps no id, position, key or text, works with storage blocked, and is about 5 KB compressed;
- a fresh agent, given only the README and the guide, measures a small game and a small site that isn't a game, neither of
  which it has seen, without help. Fix what trips it and run it again.

**Show it:** the browser tests, the requests a visit makes, and the fresh agent's two reports.

### Afterwards

Read the test, keep or drop the change, then do step 6 again with the next lead. Score predictions against volunteers.

Once there are two weeks of marks, see whether people who reach 15 and 60 seconds come back more often than those who
don't. They may simply be keener, so the stronger proof is a test that raises the 15-second share and the share who come
back with it. If neither shows, the marks are the wrong target, and that is worth knowing early.

If two tests in a row don't move the 15-second share, look at who arrives and what the ad promised before changing the
page again.

## What to try

| People stop | Look for | Try |
| --- | --- | --- |
| before the page is usable | a slow first screen, Play below the edge of a small phone | words and Play first, film and pictures after |
| before pressing Play | no idea what the game is, something else that looks like the button, a promise the ad made and the page doesn't keep | say what it is in one line, show real play, one main action, the ad's own words and picture |
| while it loads | a long wait, no sign of progress | start loading before Play is pressed, the first scene first, show real progress |
| before they have control | menus, settings, an introduction, a countdown, a start button that looks unready | start a first visit in play with good defaults, make start the main thing as soon as it works |
| before 5 seconds | an unclear first move, no response | one clear objective, the control shown where it is used, an answer to the first input at once |
| **before 15 seconds** | instructions that interrupt, failing at once | **the main action early, instructions later** |
| before 60 seconds | no reason to go on | progress, a new challenge, a quick replay |

## Privacy and consent

| Part | Keeps | Never keeps | For |
| --- | --- | --- | --- |
| Recorder | stages reached, times to a tenth of a second, the kind of first action, screen width group, page version, first visit or not where allowed | ids, addresses, positions, keys, text | as the creator decides; 52in1's daily totals, 90 days |
| Volunteer test | taps on the test's own screens, times, answers, whether they knew the game | names, addresses, device details | until its report is made, 90 days at most |
| Predictions | the picture, the question, the answer, the model and the date | | with the site's results |

- Only material the creator may share goes to a model or a volunteer.
- Volunteers are 18 or older and agree first. Closing the page ends it. Their words are for the creator, and are published
  only if they say so.
- Creators' numbers and volunteers' answers never enter this repository. It is public.

**What a volunteer reads first:** *You're helping to test a game's first minute. We'll show you a few screens and ask
what you would do. We keep where you tap on them, how long you take and what you write. We don't ask your name, and we
keep nothing about you or your device. Close the page to stop at any time. Nothing is sent unless you send it. You need
to be 18 or older.*

**For 52in1's privacy page**, after the sentences on timing a launch, once the owner says yes: *On the pages our ads
open, we also time how soon the page is ready and count whether your first action is Play, something else or nothing. In
supported games we count whether you play for 5, 15 and 60 seconds, leaving out menus, pauses and time in another tab,
whether this is your first visit, and whether you come back within a week. These are daily totals of the same kind. We
also note how far you got on the record of that play, to see whether players who get further come back.*

## Decisions

Made, and why:

1. **52in1 first, in small parts.** The owner, 2026-12-20: it is mostly for keeping 52in1's players, and leans on little
   parts. So the script for other people's sites comes last, and nothing is rebuilt that 52in1 already has.
2. **Plain JavaScript, no build step, nothing to install to use it.** Playwright is for development only. It is how the
   owner's other tools work, and a creator can read all of it.
3. **Arrivals are pages seen.** Requests include ad platforms' own systems.
4. **A gap adds at most 10 seconds.** Without a limit, a forgotten tab counts as play.
5. **Unknown is shown as a range.** Leaving it out would flatter every number.
6. **A test's size is fixed before it starts, and its versions run at the same time.** Looking every day and stopping at
   a good one finds differences that aren't there. Before-and-after comparisons measure the ads.
7. **Portals' signals work as they are.** Inventing another would ask creators for work they have already done.
8. **One model by default, in an empty folder, answering in pixels.** The brief asks for one to be enough. A model that
   can open other files can find the answer.
9. **Volunteers send their own answers.** No server to run and nothing taken without them. If fewer than half of those
   who finish send their code, add a small server.
10. **52in1 keeps its own code** for measuring and shares the definitions and the test timelines, not the script.

The owner's to make. Work goes on at the default until then:

| Question | Until then |
| --- | --- |
| The privacy sentences above, and counting the rest on 52in1 (step 3) | built, not released |
| May the first test change the game as well as 52in1's pages (step 6) | 52in1's pages only |
| Publishing the volunteer page from this repository (step 7) | runs locally |
| Who to invite, and where | nobody is invited |
| Releasing it as a package others install | not released |

## What could mislead us

- **Visitors who aren't people.** Count pages seen, and keep the server's count beside it. Some automated visitors run
  scripts too, so show visits with no input at all on their own.
- **Lengths that arrive late.** When a tab closes, a play's length may only arrive on the next visit. People who never
  return then look as if they left at once, and any link between playing and returning looks stronger than it is. Count
  marks as they are passed.
- **Games that send no signal.** Their active play is unknown, never zero.
- **People who don't allow measuring.** They are unknown too. Say how many.
- **A test that reads well on day two.** Wait for its number.
- **A model that sounds certain.** Score it against people and against the biggest button.
- **A faster start that people don't enjoy.** That is what the check at 60 seconds is for.
- **A reason nobody gave.** A missed tap or an early exit says where someone stopped, not why. Ask volunteers.

## Ledger

*todo*, *doing*, *done* or *handed over*. Update the row in the commit that changes it.

| Step | What | Needs | Status | Shown by |
| --- | --- | --- | --- | --- |
| 0 | The repository and this plan | | done | the first commits |
| 1 | The measures and the report | | todo | |
| 2 | 52in1's baseline, and who comes back | 1 | todo | |
| 3 | 52in1 counts the rest | 1 | todo | |
| 4 | Automated runs | 1 | todo | |
| 5 | Predictions | 4 | todo | |
| 6 | One change, tested on new visitors | 2, 3, 4, 5 | todo | |
| 7 | The volunteer test | 5 | todo | |
| 8 | For other creators | 1 | todo | |

## Waiting

Nothing yet. Each line here says what is needed, from whom, and the command or action that comes next.

## Sources

Read on 2026-12-20 unless noted.

- [Meta, video advertising](https://business.secure.facebook.com/business/resources/video-advertising): the first three
  to five seconds, a clear call to action that matches its button, captions for people watching without sound.
- [Google, the ABCDs of effective video ads](https://support.google.com/google-ads/answer/14783551): attention,
  branding, connection, direction.
- [What Would GPT Click](https://arxiv.org/abs/2605.18302) (May 2026): model and human first clicks compared in 12
  studies. It tested only OpenAI's models, mostly on desktop sites.
- [CrazyGames' game events](https://docs.crazygames.com/sdk/game/) and [its loading
  tips](https://docs.crazygames.com/resources/getting-to-the-first-frame/): when to send each signal, and to count
  loading up to the first moment of real play.
- [Poki, easy access and onboarding](https://developers.poki.com/guide/easy-access): first-time players skip the title
  and level screens, tutorials show rather than tell, the rest loads during play. Its page on signals didn't load that
  day. Check the names before relying on them in step 8.
- [Nielsen Norman Group, how many participants](https://www.nngroup.com/articles/summary-quant-sample-sizes/) (2021): 40
  for a success rate within 15 points, at 95% confidence.
- [Claude, coordinates in pictures](https://platform.claude.com/docs/en/build-with-claude/vision-coordinates.md): ask
  for pixels, and the sizes above which a picture is shrunk.
- [web.dev, lab and field data](https://web.dev/articles/lab-and-field-data-differences) and [MDN,
  sendBeacon](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon): why automated runs and real visits
  differ, and sending as the page goes out of view.