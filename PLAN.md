# First Tap: the plan

Written 2026-12-20 from [PROMPT.md](PROMPT.md), the owner's brief. The brief says why. This file says what to build
and in what order. [CLAUDE.md](CLAUDE.md) says how to work here. Where things stand is in the [ledger](#ledger).

**Using it.** Take the steps in the ledger's order. Each says what to build, when it is done and how to show it. The
plan fixes results, not methods: when something better turns up, use it and change the plan in the same commit, with a
line under [Decisions](#decisions). Don't make a *Done when* easier to reach. When the rest of a step needs the owner,
volunteers or time, finish everything else, mark it *handed over*, write what it needs and the exact next command
under [Waiting](#waiting), and go on.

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

**Behind both: the share of new players who come back**, between 12 hours and 7 days after their first play. Nothing
shows yet that reaching 15 seconds brings people back. First Tap measures the two apart and finds out.

It gives a creator three things:

1. **Where new visitors stop**, step by step from arrival to 60 seconds, with what isn't known shown as unknown, and
   whether each step keeps the promise of the one before.
2. **One change worth trying**, with the evidence for it.
3. **A fair test** of that change on new visitors.

The plan is finished when 52in1's first test has been read, and another creator can get to a first report from the
README alone.

## What we know already

- **52in1 counts part of the path.** It has each landing page's visits and presses of Play, the time from Play to the
  game's page loading, the first input and control (where the game says so), and how long a game was open. It doesn't
  know whether a page was seen, what people do instead of pressing Play, or how long they actively played. And nothing
  ties a launch to the landing page it came from.
- **Its numbers are private.** The first reading is in `private/52in1/baseline.md` on the owner's machine, with leads
  for the first change, what gets in the way in 52in1's code, and the traps in its data. Read it before steps 2 to 8.
  If it isn't there, step 2 makes a new one.
- **People come for something they were shown.** An ad, a post or a shared link makes a promise before the page does.
  The page can match it and the game still open on something else, so the check goes all the way to the first moment
  of play.
- **A request is not a visitor.** Ad platforms' own systems fetch landing pages with ordinary browser names. Only a
  page that was on someone's screen counts as an arrival.
- **An automated run has to say it is a phone.** Some games start differently by what the browser calls itself. A
  phone-sized window with a desktop's name measured the wrong start here, and its time matched real phones by chance.
- **Models find the obvious button and miss how people differ.** In a 2026 study of 45 tasks with 3,431 people, a
  model's first choice matched people's in 71% of tasks, yet its spread of clicks differed significantly from theirs
  in 53%. It favoured labels that shared words with the task. So a prediction is a lead to check, never a stand-in for
  players, and the task never uses the button's own words.
- **The question works, the sealed folder didn't.** On 2026-12-20 Claude Opus 5.5 and GPT-6.3 Astra put the tap on the
  intended button every time, in the picture's own pixels, and their lists of what might stop people were the useful
  part. But asked to, both could read a planted answer outside their folder. Step 6 closes that.
- **Ad advice carries over in part.** Meta says the first three to five seconds decide whether people keep watching,
  asks for a clear call to action that matches its button, and notes that many watch without sound. Google's advice is
  to win attention early, show the product from the start, keep the message simple and say what to do next. It names
  no number of seconds. The 5, 15 and 60 second marks are First Tap's own.

## The measures

### Who is counted

- **Everyone who sees the page** is one total, with no cookie and no id. Everything after that is counted only for
  those who allow measuring. The difference is *not measured*, and it's a known number.
- **New** means this browser holds nothing of the site's from before. When that can't be told, the visit is unknown. A
  reload within 30 minutes is the same visit.
- **Times** run from when the page was asked for, so a slow start counts, and so do people who leave before anything
  shows.

### Stages

| Stage | Reached when | Not enough |
| --- | --- | --- |
| Arrived | the landing page is on the visitor's screen | a request, a preload, a tab never looked at |
| Usable | Play is drawn, on the screen, uncovered, and the page answers. Kept with whether it took a scroll | the page's load event |
| First action | the first tap, click, key press or scroll, kept as Play, another control, an empty spot, a scroll or none | |
| Play chosen | Play is pressed | |
| Loaded | the game says its loading is over | the game's page loading, which is kept under its own name |
| First input | the player's first real input inside the game. It can be on a loading screen or a menu | an input made by the page itself |
| Control | the game says the player can act | a start signal sent during a demo |
| Active play | the player's first input once they have control; the clock starts | a tap in a menu |
| 5, 15 and 60 seconds | the clock passes each mark | |

Each stage stands on its own. Some games give control before any input, so a later stage doesn't prove an earlier one.
Only active play does, for the first input and control.

A visitor *found Play* if they pressed it within five seconds of arriving, whatever they did first. A visit with no
tap is a result too, and is counted as one. Whether people saw what the game offers is a question for volunteers.

### The promise

Something made each person come: a paid ad, a social post, a shared link, a search result, a friend's invite, a game's
card on the front page. That is their **way in**, and it makes a promise. First Tap follows it to the first moment of
play and checks each hand-over: **what brought them → the page → the game as it boots → the first thing they play**.

| Matches | Ask at each hand-over |
| --- | --- |
| The game | Is it the same game, and the same build? |
| The moment | Is it what they were shown: the view, the place, the weather, the character? Or must they find it in a menu? |
| The look | Is it what this phone really draws? Ads are often filmed on better graphics. |
| The words | Do the headline, the price, the time it takes and the controls still hold? Is it in their language? |
| The maker | Is it by the AI, or the person, that was named? |
| The next tap | Does it lead where it says? |

Each hand-over is *kept*, *partly kept* or *broken*, with both pictures and one sentence saying why. It is looked at
as a phone, since that is what most visitors hold.

### The clock

- One clock runs for the whole visit, across every game in it. Each game's own marks are kept beside it.
- It starts at the player's first input once they have control. A finger or key already down counts from the moment
  control comes.
- It stops for loading, menus, introductions, countdowns, pauses and whenever the page is out of view.
- The time between two inputs counts once the second one comes, and at most 10 seconds of it. Nothing counts after the
  last input. So one tap and a forgotten phone is no time at all.
- Acting is a tap, a click, a key, a button, a stick pushed past its rest, or a mouse moved while the game holds the
  pointer. Holding any of them down is acting until it's let go or the page loses it.
- A mark is counted as it is passed, so a closed tab loses nothing.
- A game made to end sooner than a mark isn't judged by that mark. It is judged by how many finished it and how many
  chose to play again. It is never stretched to reach one.

The 10 seconds are First Tap's own rule, not the brief's. The report says how many players it held back from each
mark, so a bad rule shows.

### Unknown

Every stage is *reached*, *not reached* or *unknown*. It is unknown when the game sends no signal for it or when the
landing page and the game couldn't be joined. A mark that never came is *not reached*.

### Numbers

- A share comes with its 95% interval (Wilson's), the number of visits behind it and the number unknown.
- Beside it stands the lowest and highest it could be if every unknown went one way. When more than one visit in five
  is unknown, the report says the share isn't reliable yet.
- The report gives the share of visitors who reach each stage, and the share of *players* (those who started active
  play) who reach 5, 15 and 60 seconds.
- A wait is the median and the three-quarter time of those who got there, next to how many never did.
- *Came back* means a new player started another play between 12 hours and 7 days after the first. Twelve hours, so
  that an evening that runs past midnight isn't a return. It is counted apart from everything else.

### The verdict

One rule, fixed before a test starts:

- Compare the share who reach 15 seconds in each version, **counted from the first point where the versions differ**.
  A change to the landing page is counted from the page seen, one after Play from pressing Play. The main share is
  shown too.
- Read it once, after the first whole day on which both versions have their planned number.
- *Keep it* when the 95% interval of the difference is all above zero and the 60-second share isn't clearly down.
  *Drop it* when it is all below zero, or 60 seconds is clearly down. Otherwise *no clear difference*. Sooner, *too
  early*.
- An unknown counts as not reached, in both versions alike.
- No verdict when the visitors split between the versions in a way chance would give less than once in a thousand
  tries.
- Coming back is shown when its week is over, but decides nothing: it needs several times more players than 15 seconds
  does.

### Four kinds of evidence, never added together

**Players** (what visitors did), **volunteers** (what people who agreed to a test did and said), **automated runs** and
**predictions**. Each has its own part of the report. The code refuses to add one to another.

## The parts

Each is small, and leans on something that exists.

| Part | What it does | Leans on | Where |
| --- | --- | --- | --- |
| Measures | stages, clock, shares, the verdict, test sizes: plain functions with no browser in them | | `src/` |
| Report | one page: where people stop, what isn't known, who comes back, what to try | | `src/report.js` |
| 52in1's numbers | turns what 52in1 counts into First Tap's counts | its landing pages' split test, its timer from Play to control, its record of plays | `adapters/52in1/` |
| Automated runs | opens the path cold, as a phone, and shows what fills each wait | a first script that works, 52in1's load times, My Game Matrix's results | `src/lab.js` |
| Promise check | lays what brought people, the page, the game as it boots and the first moment of play side by side | the ads and posts in my-ai-marketing, the automated runs' pictures | `src/promise.js` |
| Predictions | asks one model, or several, what a new player would do first | the `claude` command, other models' if installed | `src/predict.js`, `src/question.md` |
| Volunteer test | asks for consent, shows a screen, takes a tap, then asks three questions | the same pictures and the same question | `volunteer/` |
| Script for other sites | the same measures for someone else's landing page and game | | `first-tap.js` |
| Command | `node bin/first-tap.mjs report · size · compare · lab · promise · predict · test · add` | | `bin/` |

One small file describes a site: its landing page, which control is Play, how its game says play has started, and the
task put to models and volunteers. Visits are kept one per line and turned into counts. Every report and comparison
reads counts, so a site that keeps only daily totals, as 52in1 does, works the same way. An app can write the same
lines itself.

## The steps

52in1 comes first, and its live counting early, because the results need days to build up.

### 1. The measures and the report

**Build** the stages, the clock, the counts, the verdict and the report, and the `report`, `size` and `compare`
commands. Put the clock's rules in `test/vectors/clock.json`: timelines of events with the seconds and marks they
should give. 52in1's own code will have to pass the same file. Make up a small set of visits to show the report, and
label it as made up.

**Done when**
- the report on the made-up visits shows the main share, every stage with reached, not reached and unknown, the marks
  after play starts, the waits, and automated runs apart from players;
- the timelines cover loading, a menu, an introduction, a countdown with a finger already down, a pause, a page out of
  view, a gap of 8 and of 30 seconds, one tap and nothing more, a held key, a touch the page loses, resuming, two
  games in one visit, a game with no signal and a game that ends before 15 seconds;
- `compare` gives every verdict above on made-up counts, an uneven split and a fall at 60 seconds among them;
- adding two kinds of evidence together fails with a plain message;
- `size` agrees with this table. Better means a share of itself: 15% becomes 16.5%, 18% and 19.5%. These are visits
  for each version. The two-sided 5% level and planned 80% power apply to the 15-second comparison
  among everyone at the split, with unknowns counted as misses. The separate check at 60 seconds
  can also reject a change. The chance of a decision when nothing changed depends on both measures.

| Share now | 10% better | 20% better | 30% better |
| --- | --- | --- | --- |
| 10% | 14,751 | 3,841 | 1,774 |
| 15% | 9,257 | 2,402 | 1,106 |
| 20% | 6,510 | 1,683 | 772 |
| 30% | 3,763 | 963 | 437 |
| 50% | 1,565 | 388 | 170 |

**Show it:** `npm test`, the report looked at on a phone-sized and a desktop screen.

### 2. 52in1's baseline

**Build** the adapter. It reads 52in1's counts for closed days, changes nothing there, and writes to `private/52in1/`.
Its landing pages' counts and its launches are two separate lists, with different people in them, so show them side by
side and never as one path. Add who comes back (`private/52in1/returns.sql`), and 52in1's and My Game Matrix's
automated results for the same games where there are any.

**Done when** one command makes the private report, the same rows given to 52in1's own report functions give the same
counts, and the stages 52in1 can't see yet say unknown.

**Show it:** the report's numbers, in chat.

### 3. 52in1 counts the rest

**Build**, in `../52in1` and by its CLAUDE.md, for the landing page most visitors arrive on and the game it opens. The
other landing pages can wait until their ads run again.
- the page seen, by everyone, as one total;
- the time until Play is usable, the first action, and Play pressed within five seconds;
- every stage after Play, and 5, 15 and 60 seconds of active play as they are passed;
- who comes back;
- all of it **kept together by landing page, version, way in, and first visit or not**. Separate totals can't say how
  many *new* visitors reached 15 seconds, or which ad's visitors leave at the first screen. The way in is the ad's,
  post's or link's own name, which 52in1's links already carry. Page, version, way in and test travel with the visitor
  into the game;
- the furthest mark, on the record 52in1 already keeps of each play. Totals alone can't show whether people who get
  further come back;
- a pause and resume signal in that game, beside the start signal it already sends.

The present timer stops listening once play starts, so the clock needs a listener of its own. Leave that timer, and the
play time 52in1 already records, as they are.

It follows 52in1's rules for measuring: only where the visitor allows it, asked again when something is sent late,
daily totals with no ids, deleted after 90 days. The mark on a play's record is the one thing that isn't a total. Its
clock passes `test/vectors/clock.json`. Its privacy page gets the sentences in [Privacy and
consent](#privacy-and-consent) in the same release, which needs the owner's yes. Without it, release the work switched
off, as 52in1 does with anything waiting for a decision, and hand the step over.

**Done when** it is live, counts from real visits come in, the private report shows the whole path, the game opens as
fast as before (`scripts/load-times.mjs` on it before and after, within its own spread), and 52in1's tests pass.

**Show it:** the live counts after the release, and one visit followed in a sandboxed browser.

### 4. Automated runs

**Build** `lab` from `private/52in1/2026-12-20/walk.mjs`, which already does one path. It opens the path cold, as a
phone that says it is one, slowed to phone speed, a few times over. It times every stage, takes a picture at each,
the game as it boots and the first moment of control among them, and at five seconds after arriving. It fails when a
stage isn't reached. Set the speed against something real phones
report with no person in it, such as the time to the game's page loading. Desktop can wait: most visitors are on
phones.

**Done when** it says what fills the wait between Play and control on 52in1's busiest path, repeat runs agree, and the
report keeps it apart from players. It uses a local copy, never 52in1.com or a game a creator uploaded.

**Show it:** the times with their spread, and the pictures looked at.

### 5. The promise, from ad to first play

**Build** `promise`. For one way in, it lays what brought people, the page, the game as it boots and the first moment
of play side by side, and asks the questions in [The promise](#the-promise). The ads and posts, with their words,
pictures and links, are in `../my-ai-marketing`. The rest are step 4's pictures, taken as a phone.

Do it first for the paid ads and social posts that bring the most people now. Then do one of each other way in: a
shared game link and its preview card, a search result, a friend's invite, a game's card on the front page, and Solo.

You judge first. Step 6's models and step 7's volunteers then start from the ad or post, as a real visitor does, and
say what they expected and whether they got it.

**Done when**
- every ad and post that brings people now, and one of each other way in, has a verdict for each hand-over, with its
  pictures;
- anything *broken* is either a lead for step 8 or, when the ad or post is what should change, a suggestion to the
  owner with both pictures;
- one command does it again, so a new ad, post, page or build can be checked before it goes out.

**Show it:** the verdicts and pictures for the busiest way in, in chat.

### 6. Predictions

**Build** `predict`. It asks one model by default, and several or all of those installed when the creator says so.
Each gets the same picture, the same task and how long the screen has looked like that, since a still can't show a
wait. `--paste` prints the question for any chat and takes the reply back.

Start from what brought the person: show the ad or post first and ask what they'd expect to see and do after tapping
it. Then, for each screen, ask whether this is it.

For each screen, ask what a new player does **in the first five seconds**: tap one of these places, wait, or nothing,
with the chances of all three adding up to 100. Then what might stop or delay them, how certain the answer is, and
what it's least sure of.

Taps come back in the picture's pixels. Send it at a size the model won't shrink (for Claude 4.7 and later, at most
2,576 pixels on the long side and 4,784 blocks of 28 x 28). The command that worked on 2026-12-20:

```sh
claude -p "$QUESTION" --model claude-opus-5-5 --restricted --safe-mode --strict-mcp-config --tools Read \
  --allowedTools Read --system-prompt "$ROLE" --no-session-persistence --json-schema "$SCHEMA" \
  --output-format json < /dev/null
```

`--restricted` is what keeps the model in its folder. `--strict-mcp-config` keeps out every connected tool's
description, which cost about fifty times as much. Codex takes the same question with `-i picture.png --output-schema
schema.json`, but its read-only mode still reads files outside the folder. `private/52in1/2026-12-20/question.txt` is
the question both answered well.

**Done when** the screens on 52in1's busiest path have predictions, a planted answer outside the folder can't be read
by any model used, a task that uses the button's words gets a warning, and an answer that can't be read or doesn't add
up is asked for once more and then marked unknown.

**Show it:** the predictions beside the pictures.

### 7. The volunteer test

**Build** `test`: a page that says what is kept and asks for consent, then shows one screen at a time, as the models
saw it. **The tap comes first**: five seconds to tap, or say they'd wait, or do nothing. Then the screen goes and the
questions come: what was it, what did you expect to happen, and what nearly stopped you? Asking sooner would change
the tap. They see the ad or post first, as a real visitor does, and at the end say whether the game was what it
showed. A volunteer sees a screen once, in one version. It is screens only: playing the live game would be measured by
52in1 as well.

Run it on the creator's own device, or share it as a plain page. The volunteer sees their answers as a code and sends
it themselves, so there is no server. `add` brings a code in.

Five to eight people on phones, who haven't seen the game, are enough to find problems. Forty put a number on it, give
or take 15 points.

**Done when** a scripted volunteer finishes it at phone size in three browsers, nothing is kept before they agree or
after they stop, the report shows volunteers' taps beside the predictions and how often each model was right, and a
page for 52in1's busiest path is ready to share with a short invitation. Who to invite is the owner's to decide.

**Show it:** the page looked at on a phone-sized screen, and its link if the owner has said yes to publishing it.

### 8. One change, tested on new visitors

**Choose** the stage that loses the most people and that one change could fix, from the steps before, with volunteers'
answers if there are any. Don't wait for them. Write down the evidence, what would prove the idea wrong and what could
get worse, in `private/52in1/`. If the best lead needs the owner's word, ask and hand the step over. Don't test a
weaker one because it is allowed. The change has to keep the promise that brought people, or mend a broken one.

**Build** it in `../52in1` as a test of its own: versions dealt at random, at the same time, at the point where they
start to differ, so the landing page's own test carries on. Fix the number of visits with `size` before it starts. It
goes live once step 3's counts are coming in. `compare` decides it, not 52in1's landing page report.

**Done when** both versions are live and checked on a phone-sized screen, counts arrive for each, and
[Waiting](#waiting) has the date it should be ready and the command that reads it.

**Show it:** the first counts for both versions.

### 9. For other creators

Keep this step small. 52in1 doesn't wait for it.

**Build** `first-tap.js`, the same measures for a site that has none. The same script goes in the landing page and in
the game. The creator marks Play, and the game calls `firstTap.control()`, `firstTap.pause()` and, if it ends,
`firstTap.end()`. It sends what's new each time the page goes out of view, to the address the creator gives. With no
address it sends nothing. It can wait for the visitor's consent before doing anything.

**Write** `docs/start.md`: from nothing to a first report in about fifteen minutes, with the signals, consent, how to
read the report, and what *active use* means for a website or an app.

**Done when** a scripted visitor on one small example gives exactly the expected visit for playing, no tap, leaving
while it loads, stopping at the menu, a pause and a page out of view; the script keeps no id, position, key or text;
and a fresh agent, given only the README and the guide, gets a first report from a small game it hasn't seen.

**Show it:** the tests, the requests a visit makes, and the fresh agent's report.

### 10. Read the results

This step needs time and people, so it is handed over at first and picked up when they're in.

- **The test**, with `compare`, on its date. Keep or drop the change, then do step 8 again with the next lead.
- **The volunteers**: score each model against them.
- **Whether the marks matter.** After a few weeks, see whether people who reach 15 and 60 seconds come back more than
  those who don't, and whether a change that raised the share brought more back. Too few to tell is an answer too. Say
  so.
- **Each way in**: which ad's, post's or link's visitors stop where. One that stops early at the first screen is a
  promise to check again.
- If two tests in a row don't move the 15-second share, look again at who arrives and what they were shown.

## What to try

Ideas to test, not findings.

| People stop | Look for | Try |
| --- | --- | --- |
| before the page is usable | a slow first screen, Play below the edge of a small phone | words and Play first, film and pictures after |
| before pressing Play | no idea what the game is, something else that looks like the button, a promise the ad made and the page doesn't keep | say what it is in one line, show real play, one main action, the ad's own words and picture |
| while it loads | a long wait, no sign of progress | prepare only what the first minute needs, start once the page is usable, show real progress, a build that is ready sooner |
| before they have control | menus, settings, an introduction, a countdown, a start button that looks unready | start a first visit in play with good defaults, make start the main thing as soon as it works |
| before 5 seconds | an unclear first move, no response, not what the page showed | **start them in what they were shown**, one clear objective, the control shown in words where it is used (many play without sound), an answer to the first input at once |
| **before 15 seconds** | instructions that interrupt, failing at once | **the main action early, instructions later**, a first try that can't be failed |
| before 60 seconds | no reason to go on | progress, a new challenge, a quick replay |
| after one game | nothing leads on | one tap to another game like it, the score they just got, what's new when they return |

## Privacy and consent

| Part | Keeps | Never keeps | For |
| --- | --- | --- | --- |
| 52in1's totals, and the script for other sites | stages reached, times to a tenth of a second, the kind of first action, screen width group, page, version and way in, first visit or not | ids, addresses, positions, keys, text | 90 days on 52in1; elsewhere as the creator decides |
| 52in1's record of a play | one more thing: the furthest mark reached, where measuring is allowed | | as long as that record, which belongs to the player's browser or account |
| Volunteer test | taps on the test's own screens, times, answers, whether they knew the game | names, addresses, device details | until its report is made, 90 days at most |
| Predictions | the picture, the question, the answer, the model and the date | | with the site's results |

- Only material the creator may share goes to a model or a volunteer.
- Volunteers are 18 or older and agree first. Their words are published only if they say so.
- Creators' numbers and volunteers' answers never enter this repository. It is public.

**What a volunteer reads first:** *You're helping to test a game's first minute. You'll see an ad or a post, then a
few screens, one at a time, and tap where you would. Then we ask what you thought it was and whether it was what the
ad showed. We keep your taps, how long you took, your answers, and whether you knew the game, for 90 days at most. We
don't ask your name and we don't keep anything about your phone. Close the page to stop. Nothing leaves your phone
until you send it yourself, and we'll see whatever account you send it from. We won't publish your words unless you
say we can. You need to be 18 or older.*

**The owner approved this paragraph for 52in1’s privacy page** after the words on timing a launch.

*On the pages our ads open, we count how many people see the page, with no cookie and nothing about you. When
measuring is allowed, we also time how soon the page is ready and count your first action, whether this is your
first visit and whether you play for 5, 15 and 60 seconds in supported games, leaving out menus, pauses and time
when the page is out of view. These are daily totals by page, game and the ad or link that brought you, kept for 90
days like the ones above. We also group totals by screen width and the page and game versions you saw. To count one
return 12 hours to seven days later, your browser stores the first play time, play duration and these visit details,
including the ad or link. We clear the note when we count the return, when you turn measuring off, or on your next
visit after seven days. One thing is not a total: the record we keep of each play also notes which of those times
you reached, so we can see whether players who get further come back. It stays as long as that record does.*

## Decisions

Made, and why:

1. **52in1 first, in small parts.** The owner, 2026-12-20: it is mostly for keeping 52in1's players, and leans on
   little parts. So the script for other people's sites comes last, and nothing is rebuilt that 52in1 already has.
2. **Plain JavaScript, no build step, nothing to install to use it.** Playwright is for development only. It is how
   the owner's other tools work, and a creator can read all of it.
3. **Arrivals are pages seen, counted for everyone.** Requests include ad platforms' own systems, and without a count
   of everyone nobody knows how many didn't allow measuring.
4. **Time counts when the next input proves someone is still there.** Otherwise a forgotten phone counts as play.
5. **Unknown is shown as a range.** Leaving it out would flatter every number.
6. **A test's size and its rule are fixed before it starts, and its versions run at the same time.** Looking every day
   and stopping at a good one finds differences that aren't there. Before-and-after comparisons measure the ads.
7. **One model by default, in a folder it can't leave, answering in pixels.** The brief asks for one to be enough. A
   model that can open other files can find the answer.
8. **Volunteers before the change, as the brief has it, but the change doesn't wait for them.** Inviting people is the
   owner's, and could take weeks.
9. **Volunteers send their own answers.** No server to run and nothing taken without them.
10. **52in1 keeps its own code** for measuring and shares the definitions and the test timelines, not the script.
11. **Game portals' own signals wait until a creator asks.** CrazyGames' `gameplayStart` and `gameplayStop` mean
    nearly the same as control and pause, so adding them later is small.
12. **The promise is checked from what brought people to the first moment of play.** The owner, 2026-12-20: an ad or
    post has to match the page and the game as it boots, and so does every other way people come in.

13. **Start from closed days.** The first private files were absent here. The baseline command rebuilds them,
    keeping arrivals requested, launches, later plays and automated checks apart. A late first record cannot
    establish a return. The hub's retained play record gets only the furthest mark.
14. **The owner approved** the privacy sentences with their counters, one live split including the game or build,
    and publishing the volunteer page here on GitHub Pages. Invitations, posts, ad changes and spending stay with the owner.

15. **No private starter files were present.** Rebuild the phone run from the local catalogue, the game's
    readiness signals and the hub's cold-start settings. Check the actual phone renderer. Send only pictures
    and the task into isolated prediction runs, with an outside-file test before any pictures are attached.
16. **No visit ids in transit.** A consenting tab keeps stage flags for a half-hour visit. It sends each new
    counter once, with no retries. On other sites, a later action can replace an earlier count by a signed
    difference. A browser that declines keeps no visit token, so two views after a reload can both count.

17. **Use the delivered link.** A renamed ad can keep its old tracking label. Match the observed label with
    the actual creative, and record both landing variants. A page-follow ad ends at the profile. Any step
    from that profile to a game is optional. A private review keeps these distinctions beside the pictures.
18. **Team checks without a second checkout.** The owner approved a public dashboard here with sample visits
    and local feedback. Only the consent page, approved pictures and public examples belong in that site.

19. **Keep practice separate.** The team page produces a different kind of code and excludes typed replies.
    Its practice game waits until its controls work. The home page of the study stays unchanged.
20. **Give the visitor five visible seconds.** Record the wait from the page request separately. A speculative
    browser fetch must not leave a landing cookie that turns the first visible visit into a return. The
    experiment still starts at the same Play press, with the same size and decision rule.

21. **Separate builders from predictors.** A build owns its screenshots, model, effort, version and game link.
    Keep the full set together when switching, with a digest for each picture. Use the exact source edition for
    fresh captures when pictures predate a release. Predictions still compare guesses on a common screen.
22. **Two-person rehearsal.** Each teammate gets five seconds with a different selected build. Compare choices
    only after both turns, then clear them. The practice covers usability and cannot decide a winning build.

23. **Review team reports before changing the dashboard.** Reproduce each issue with made-up data.
    Protect the last valid report, refresh a saved practice visit as moves continue, preserve the order of a
    retried build comparison and keep private notes separate from a public GitHub report.

24. **Accumulate feedback privately.** No automatic posting. When two tabs write at once, serialize the
    writes in browsers that support Web Locks. Before imported wording replaces a saved note, let the
    reviewer keep their own version, take the other or apply only the status.

25. **Review the current screens against the December 20 reports.** Keep the timed pictures, model answers
    and exact game titles intact. Label whole phone viewports, distinguish the games' different scenes,
    and make tap positions readable one at a time. Protect unsaved reviews. Show sampling uncertainty
    separately from the effect of missing visits, and all arrivals separately from assigned Plays.
    [UI findings and decisions](docs/ui-review.md) record what held up and why some proposed fixes changed.

26. **Keep the assignment and let its last day settle.** Read the same first qualifying arrival day once the
    server has closed its write window. Keep unlinked visits unknown in descriptions and in the assigned
    denominator for the decision. Record additional breakdowns only at the final read. Preserve control
    after a hidden load, require a visible move for active play and use the ordinary play record only
    when a game has no active clock. [Code review decisions](docs/code-review.md) cover the evidence,
    the creator script, reports, lab and study checks.

27. **Keep later opens separate from a missed first start.** The same assigned visitor may see the
    ordinary garage on a later play. Record that once, and show it and the uncapped marks at the final
    read. Withhold conflicting return groups. Keep the two actual preview pictures beside the demo
    simulator, which opens on a made-up early read. See the [second full review](docs/code-review.md)
    for the remaining creator, clock, permissions and screen decisions.

28. **Rehearse the promise on games without ads.** Use a clearly labelled mock campaign for each ferry and
    engine edition. Keep the actual menu and first playable screenshot with that build. Time the landing,
    first control and game canvas during verified input separately. The [speed flags](docs/speed.md) are
    lab checks. They can identify a stalled screen, but cannot tell us that a player quit or why.

29. **Check missing signals beside the original decision.** Keep the fixed comparison. Show when
    missing outcomes could erase its apparent gain or loss. Label the sizing denominator, separate
    the 60-second guard, and count Start as a menu action. Measured visits alone cannot show how
    many declined. The owner approved the return-note clarification and cleanup. The
    [audit decisions](docs/code-review.md#claude-fable--audited-version-f8802f7) cover all 13 items.
30. **Show when preparation can save time.** Compare extra transfer, request and unpacking time
    with work removed from a device. Use measured loads above five seconds to suggest checking a
    progress hint. Reserve optional practice for a verified loading wait above ten seconds. Neither
    the menu nor the countdown qualifies. The preview never changes a game or counts as a visit.

31. **Repeat before comparing speed.** Use three cold starts for each of the 14 paths, with a visible
    game and verified touch input for the next 15 seconds. Show the worst frame gap alongside the
    median. Highlight a recurring moment only when every run had a long gap within the same second
    of one another. Keep the [separate music-cache check](docs/speed.md#a-ferry-pause-worth-tracing)
    out of the frame summaries. Separate a lead for profiling from a cause of player loss.

32. **An extension of 52in1 and its marketing, closer to the marketing.** The owner, 2026-12-21: once the workflow
    and the dashboard's results are ironed out, First Tap is likely to fold into `../my-ai-marketing`. Until then it
    stays its own repository.

Reviewed on 2026-12-20 by GPT-6.3 Astra, Gemini 4 Carbon, MetaMuse 1.3, Grok 4.7 and a fresh Claude. Each finding was
checked against the code, the data or a test run before it went in. Turned down, with reasons: counting at most 2 to 3
seconds after an input (racing and puzzles have longer gaps), counting a second play the same evening as coming back
(that is playing on), judging a change after Play by everyone who saw the page (the versions are the same until Play,
so it only hides the difference), and dropping the automated runs (they are what shows what fills a wait).

Remaining decisions for the owner. Work continues with the choices below.

| Question | Until then |
| --- | --- |
| Changing an ad or post that shows something the game doesn't open on (step 5) | suggested, with both pictures |
| Who to invite, and where | nobody is invited |
| Releasing it as a package others install | not released |

## What could mislead us

- **Visitors who aren't people.** Count pages seen, and keep the server's count beside it. Some automated visitors run
  scripts too, so show visits with no input at all on their own.
- **Lengths that arrive late.** When a tab closes, a play's length may only arrive on the next visit. People who never
  return then look as if they left at once, and any link between playing and returning looks stronger than it is.
  Count marks as they are passed, and leave out players only heard of because they came back.
- **People who come back in another browser.** An ad opens inside Facebook's or Instagram's own browser. The same
  person in Chrome or Safari later looks new, so the share who come back is a floor.
- **Games that send no signal.** Their active play is unknown, never zero.
- **An automated run that isn't what it seems.** Check what the game does differently for a phone before believing its
  time.
- **An ad that shows more than a phone gets.** Compare it with the phone's own picture, not with the film it was cut
  from.
- **A test that reads well on day two.** Wait for its number.
- **A model that sounds certain.** Score it against people.
- **A faster start that people don't enjoy.** That is what the check at 60 seconds is for.
- **A reason nobody gave.** A missed tap or an early exit says where someone stopped, not why. Ask volunteers.

## Ledger

*todo*, *doing*, *done* or *handed over*. Update the row in the commit that changes it.

| Step | What | Needs | Status | Shown by |
| --- | --- | --- | --- | --- |
| 0 | The repository and this plan | | done | the first commits |
| 1 | The measures and the report | | done | `node bin/first-tap.mjs report --example`, [guide](docs/measures.md), clock vectors, [signal audit](docs/code-review.md), [report validation](docs/dashboard-feedback.md#retest-on-20-december-2026) and verdict tests |
| 2 | 52in1's baseline, and who comes back | 1 | done | `node adapters/52in1/baseline.mjs`, parity and return tests |
| 3 | 52in1 counts the rest | 1 | done | 52in1 `a7b85c2a`, visibility fixes `d2e8162b` and `6af4ec84`, [return-note privacy and expiry](https://52in1.com/privacy/) `1e7da7ee`, `node adapters/52in1/live.mjs`, private sandbox and load checks |
| 4 | Automated runs | 1 | done | [42 cold-start checks and speed flags](docs/speed.md), [ferry pause](docs/speed.md#a-ferry-pause-worth-tracing), [preparation costs and waits](docs/speed.md#decide-what-to-prepare-in-advance), [cold runs](docs/lab.md) with or without a countdown, verified phone renderer, menu and direct starts kept apart with `lab --rain` |
| 5 | The promise, from ad to first play | 4 | done | [Mock campaigns](docs/team.md#follow-a-mock-ad), [Build gallery](docs/team.md#switch-games-and-builders), [Picture review](docs/promise.md), `node bin/first-tap.mjs promise private/52in1/audit.json` |
| 6 | Predictions | 4, 5 | done | [Screen retests](docs/ui-review.md), [blind predictions](docs/predict.md) and [picture review](docs/prediction-report.md), two verified adapters |
| 7 | The volunteer test | 5, 6 | done | [Separate two-person practice](docs/team.md#start-with-two-people), [Shareable test](https://michaelcrosato.github.io/my-first-tap/), three browsers and [invitation](docs/volunteer.md) |
| 8 | One change, tested on new visitors | 2, 3, 4, 5, 6 | done | 52in1 `a01ed451`, reopening check `c52473c8` · both starts live, [preview instructions](docs/team.md#check-the-live-starts-on-a-second-phone). Both groups received real assignments. The first private snapshot is in `private/52in1/first-counts/`. |
| 9 | For other creators | 1 | done | [Team dashboard](https://michaelcrosato.github.io/my-first-tap/dashboard/), [team checks](docs/team.md), [Guide](docs/start.md), three browsers and a first report from a fresh copy, [guided demo and feedback retest](docs/dashboard-feedback.md), [sharing and reconciling feedback](docs/team.md#share-feedback), [sample funnel and prediction comparison](docs/judging.md), [first-look check](docs/first-look.md) |
| 10 | Read the results | 7, 8 | handed over | [Return check](docs/follow-up.md), [settled comparison and private checks](docs/code-review.md), private volunteer scores. Needs people and time. |

## Waiting

All first-visit, play and enrollment counts stay in the owner's ignored folder. The public dashboard
uses sample visits. The commands below are for the owner, from the First Tap folder. The live commands
need the sibling 52in1 checkout and its normal read access. See [the team guide](docs/team.md)
for the checks that work with this repository alone.

- **First race.** Run `node adapters/52in1/live.mjs` for arrival, delivery and enrollment counts only. First
  estimated enrollment check on 2027-01-02 UTC. Use `node adapters/52in1/live.mjs --read private/52in1/test.json`.
  An early check reads enrollment alone. Wait for the first closed UTC day with enough assigned visits in
  both arms, then allow the following UTC day for its last counters. If January 1 qualifies, the
  earliest read is January 3 at 00:00 UTC. Review the frozen file with `node bin/first-tap.mjs compare private/52in1/compare.json`.
  Read the `signals` warning and check measurement loss before acting on a result. Do not reopen
  a test or change its target. Open `private/52in1/diagnostics.html` after the verdict to explore where each group stopped.
  The sample, the evidence and what could prove the idea wrong are in `private/52in1/first-race.md`.
- **Volunteers.** The owner chooses whom to invite using [the short invitation](docs/volunteer.md#a-short-invitation).
  Import each consenting person's code with `node bin/first-tap.mjs add private/52in1/study.json`.
  Inspect `private/52in1/volunteers.html` and delete codes and replies when finished, within 90 days.
- **Returns and ways in.** Run `node adapters/52in1/follow-up.mjs` nine UTC dates after the last
  included arrival date, before the 90-day expiry. Review `private/52in1/follow-up.html`. Run
  `node adapters/52in1/live.mjs --closed` for the separate paths and active marks. Recheck the pictures
  for links whose visitors leave early. After two tests without a gain, reassess who came and why.
- **The next change.** Review [the result rule](#the-verdict) and the pictures in the private promise gallery.
  Keep or drop the first change after the read. If there is no clear improvement, keep the original while
  deciding what to try next. The owner decides on any further release, ad or copy change.

## Sources

Read on 2026-12-20 unless noted.

- [Meta, video advertising](https://business.secure.facebook.com/business/resources/video-advertising): the first
  three to five seconds, a clear call to action that matches its button, captions for people watching without sound.
- [Google, the ABCDs of effective video ads](https://support.google.com/google-ads/answer/14783551): attention,
  branding, connection, direction.
- [What Would GPT Click](https://arxiv.org/abs/2605.18302) (May 2026): model and human first clicks compared in 12
  studies. It tested only OpenAI's models, mostly on desktop sites.
- [Poki, easy access and onboarding](https://developers.poki.com/guide/easy-access) and [CrazyGames' loading
  tips](https://docs.crazygames.com/resources/getting-to-the-first-frame/): first-time players skip the title and
  level screens, tutorials show rather than tell, the rest loads during play.
- [CrazyGames' game events](https://docs.crazygames.com/sdk/game/): when a game portal's start and stop signals are
  sent.
- [Nielsen Norman Group, how many participants](https://www.nngroup.com/articles/summary-quant-sample-sizes/) (2021):
  40 for a success rate within 15 points, at 95% confidence.
- [Claude, coordinates in pictures](https://platform.claude.com/docs/en/build-with-claude/vision-coordinates.md): ask
  for pixels, and the sizes above which a picture is shrunk.
- [web.dev, lab and field data](https://web.dev/articles/lab-and-field-data-differences) and [MDN,
  sendBeacon](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon): why automated runs and real
  visits differ, and sending as the page goes out of view.
