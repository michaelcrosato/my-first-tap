# A first report and a fair test

All visits and numbers below are made up. Keep your own files under `private/`. The example and reports work offline.

```sh
node bin/first-tap.mjs report --example
```

Open `private/report.html`. The first card shows the share of measured new visitors who got to 15 seconds of active play. Two did, seven fell short and one is unknown.

- **Share of known visits.** Two of nine reached the mark, or 22.2%.
- **95% interval.** Rates from 6.3% to 54.7% are plausible for similar visitors based on those nine visits. A wide Wilson interval means the estimate is imprecise.
- **Unknown visits.** For these ten visits alone, the share is 20% if the missing visit fell short or 30% if it reached the mark. With no missing visits there is no second range to show. More than one in five unknown makes a share unreliable.

In this example, 3 of 10 never chose Play. That suggests a question to investigate. With ten or fewer known results, changing a single result moves the share by at least ten percentage points. Wait for more visits before drawing conclusions. This reminder does not set a test size.

Read down to see what happened. A solid bar shows who got there, a pale bar shows who didn't and stripes show who we can't tell. Each stage stands alone. Look at the wait for people who got there alongside how many never did. The median is the halfway time. The next time is when three out of four got there. For the checks after play starts, only players who acted with control count.

## Bring visits

Use one finished visit per line in a `.jsonl` or `.ndjson` file, as in [the example](../examples/made-up/visits.jsonl). A reload within 30 minutes stays in the same visit. A load nobody saw isn't a visit.

```sh
node bin/first-tap.mjs report private/visits.jsonl --out private/first.html
```

| Field | What to put there |
| --- | --- |
| `kind` | Always `"players"`. Other kinds of evidence have their own tables. |
| `arrived` | When the page appeared, in seconds from the request. Use `true` for a seen page with no time. |
| `measured` | Use `false` for just a page seen. Never send other details for that visit. |
| `new` | `true` if the browser had no prior site data, `false` for a returning visitor, `null` if unsure. |
| `usable`, `play` | Seconds from request to an uncovered, responsive Play button and to pressing it. |
| `scrolled` | Whether it took a scroll for Play to be usable. |
| `action` | The first action, one of `play`, `other`, `empty`, `scroll`, `none`. |
| `found` | Whether Play was chosen within five seconds of arrival. If omitted, this needs two numeric times. An untimed arrival and a timed Play leave it unknown. No Play means it was missed. |
| `pageLoaded`, `loaded` | Seconds from Play to the game's page loading and to the game saying it finished loading. |
| `input`, `control`, `active` | Seconds from Play to the first real input, control becoming available and first input with control. |
| `seconds`, `uncapped` | Active seconds across games, with and without the ten-second cap on gaps between inputs. |
| `s5`, `s15`, `s60` | Optional when active play began but you have no duration. Give a known mark as `true` or a known miss as `false`. An absent or `null` mark is unknown. A numeric duration, even zero, supplies all three marks. |
| `returned` | Another play 12 hours to seven days later. Leave unknown until the week is over. |
| `completed`, `replayed` | Whether a short game ended and the player chose another round. |

For any timing stage, use `true` for reached without a time, `false` for missed, and `null` or a missing field for unknown. An active start proves input and control. A visit with a working clock but no mark fell short. If you can't tell when the player got control, leave active play and the times unknown. Keep only tenths of seconds in exports. Never round a player up to a mark.

For example, the made-up visit below tells us someone chose Play and started playing. We know they reached five seconds. We cannot tell whether they found Play in five seconds or reached either later mark.

```json
{"kind":"players","new":true,"arrived":true,"play":6,"active":2.5,"s5":true,"seconds":null}
```

If a game is designed to finish before a mark, declare that mark for the whole report. For example, use
`node bin/first-tap.mjs report private/visits.jsonl --short-before 15` or add `"shortBefore": 15` to the
details file. Choose 5, 15 or 60. Check finishes and replays instead of the later marks.

A file containing only measured visits cannot establish how many visitors declined. If you counted page
views separately for exactly the same pages and dates, supply that total as `seen` in the details file.
Without it or explicit anonymous page views, coverage stays unknown.

## Bring totals

The same command accepts `private/counts.json`. A minimal made-up example follows.

```json
{
  "kind": "players",
  "total": 10,
  "stages": {
    "arrived": {"reached": 10},
    "active": {"reached": 4, "unknown": 1},
    "s15": {"reached": 2, "unknown": 1}
  },
  "afterStart": {"s15": {"reached": 2}},
  "waits": {"active": [1.1, 2.5, 5.3, 7.2]}
}
```

`total` counts measured new arrivals. Stage names are the ones above, plus `s5`, `s15`, `s60` for the marks. An omitted stage is fully unknown. An omitted `unknown` in a reported stage means zero. Use the same pair of counts for `afterStart` marks, `returned`, `completed` and `replayed` out of active starters, and `scrolled` out of usable visits. Supply `shortBefore` as the first mark the game is designed to finish before.

Optional coverage counts are `seen`, `measured`, `returning` and `newUnknown`. Supply the first action totals under `actions`, and `heldBack` keyed by mark for players who reached it only without the gap cap. `capUnknown` counts players without uncapped times. For waits, supply measured times or an object with `n`, `median` and `p75` per timed stage.

To add a title, a proposed change and tables for players, automated runs, predictions or volunteers, pass `--details private/details.json` like [this made-up file](../examples/made-up/details.json). Each table has one kind. Its cells are plain text.

Coverage counts must fit inside one another. For example, measured visits cannot exceed page views. Waits must be finite and non-negative. Supply no median or three-quarter time if nobody was timed.

## Fix one test before it starts

Randomly deal two versions at the first point they differ. Keep the same version for that visit. Use `arrived` for a landing page change or `play` for a change after pressing Play.

**Size the test from everyone at the split.** Divide the number who reached 15 seconds by everyone who reached the split. Count unknowns as misses. The headline report uses only known outcomes from arrival, so the two shares can differ.

For example, suppose 1,000 visitors press Play, 120 reach 15 seconds and 200 have unknown results. That is 15% of 800 known visits but 12% of everyone at Play. A 20% relative gain from 12% to 14.4% needs 3,122 visits per version. If the starting share at the split really is 15%, the same lift takes it to 18%.

```sh
node bin/first-tap.mjs size 15 20 --from play --out private/plan.json
```

This second example needs 2,402 new visits per version. The calculator aims for 80% power at a two-sided 5% level for the 15-second comparison alone. The separate 60-second check adds another way to drop a change. When nothing changed, the chance of a keep or drop decision can therefore exceed 5%.

Keep the plan unchanged. In a copy called `private/test.json`, keep the required `"kind": "players"` at the top level. Leave automated runs, predictions and volunteers out. Put one row per UTC day in `days`, including empty days. Set `start` to the first UTC date to check for an omitted first day. Here is one made-up row.

```json
{"day":"2026-01-01","seen":9000,"a":{"total":2500,"s5":950,"s15":375,"s60":150},"b":{"total":2520,"s5":980,"s15":{"reached":454,"unknown":21},"s60":167}}
```

A is the original. B is the change. Each `total` is how many reached the split. Supply all measured new arrivals together in `seen` for a split after Play. Those who never pressed Play weren't assigned a version. Check enrollment only until the first whole day when both totals reach the target. Once that day has ended, read it once.

The dashboard's **Last closed day counted** tells you how far the file goes. A closed day can still leave both groups short. **Too early** shows the remaining visits for each group that needs more. It hides results until the sample is complete.

**All new arrivals** is a separate summary across the page. It uses known outcomes and shows the effect of missing visits separately. For a split at Play, this includes people who never chose Play. For a split on arrival, it combines A and B. Only the difference between assigned groups decides the test.

```sh
node bin/first-tap.mjs compare private/test.json --out private/verdict.json
```

The command skips open days and stops at the first qualifying day. `--out` for size and compare refuses to overwrite a file. When the sample is short, the command prints **too early** and leaves the output path free for the final decision. Uneven enrollment with an exact two-sided binomial probability below 0.001 gives no verdict. Unknowns count as missed in both versions for this decision. Each `delta` is B minus A, as a fraction. The 95% interval uses Newcombe's method with independent Wilson intervals. Keep a clear 15-second gain unless there is a clear loss at 60. Drop a clear loss at either. Otherwise there is no clear difference. Review returns separately once their week has passed.

### Check the signals before acting

Beside a completed verdict, `signals` audits the counts at 15 and 60 seconds. This check leaves the decision, sample and timing unchanged. An early exit and a lost signal can look alike.

- **Unequal measurement.** Each version shows its unknown count out of everyone assigned to it. The audit flags a difference when the 95% Newcombe interval for the difference in unknown shares excludes zero. This uses each version’s own total even when A and B differ in size. More than one in five unknown in either version also triggers a warning.
- **Could the direction change?** `reachRange` gives the lowest and highest change in the share reaching the mark. The low end lets only A’s unknowns reach it. The high end lets only B’s reach it. These bounds describe these visits alone. The audit flags a clear gain at 15 seconds or a clear loss at either mark if the range includes zero.

Try **Missing signals** on the dashboard. A records 375 of 2,500. B records 300 of 2,500 with 500 unknown. Both have 15% among known results. The fixed rule says **Drop it**, but the change could range from −3 to +17 percentage points. Check the game link and counters in both versions before acting. Keep every assignment in the original comparison.

## Late counters on 52in1

The owner’s `node adapters/52in1/live.mjs --read private/52in1/test.json` uses the same first qualifying arrival date. The site accepts counters from that date throughout the following UTC day. For example, if the target is reached on January 1, the earliest final read is January 3 at 00:00 UTC. The read includes January 1 visits that kept playing into January 2. Visitors who arrived on January 2 stay outside this comparison. An early read checks enrollment only. If the last date still accepts counters, `settling` names that date and `ready` gives the next check.

Before adding counts together, the read checks each assignment, arrival day, way in, screen width group and landing version. For this split at Play, the number assigned must match Play presses. No game stage can have more visits than Play. The 60-second count must fit inside 15 seconds, and 15 seconds inside active play. If these checks fail, the read names the day and counters to check. It saves no decision. Keep the original groups intact.

After a balanced, complete read, the private folder contains `compare.json` for the decision. Open `diagnostics.html` for the stages, waits and two other checks from that same read. Keep it and `diagnostics.json` private.

- **Which start opened?** Check how often the other start opened first (`missed-arm`). A later switch (`reopened`) means the assigned start opened first and the other one opened later in the same visit. Count each visit once per signal. Recording later switches began during the test, so this count is a lower bound. Everyone stays in the group they drew.
- **The ten-second gap cap** compares recorded marks with and without the cap in each assignment. The apparent gap adds extra marks without the cap only where the counters agree. A ten-second cap cannot change the five-second mark. Conflicting groups have their own unknown count for active players who might have missed a mark because of the cap. A lost signal can also make a gap look larger or smaller.

These checks can suggest a next test. They cannot tell us which part of the opening mattered or change the original decision.

A Play without a joined game may mean the person left during startup or the link was lost. The descriptive report keeps it unknown. The decision keeps that person in their assigned group and counts missing marks as misses. Check [returns](follow-up.md) after the full return window.
