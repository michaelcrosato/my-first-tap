# Did more players return?

Run the follow-up after the [fixed comparison](measures.md#fix-one-test-before-it-starts) has produced `private/52in1/compare.json`.

```sh
node adapters/52in1/follow-up.mjs
```

If it is too soon, the command gives the next UTC date and reads no live results. The last arrival day must close. Allow one day for play to start and a full week for a return. Run it before the earliest day leaves the 90-day history. Open `private/52in1/follow-up.html`. Later runs use the saved `follow-up.json`. Keep both files private with their original comparison.

The report checks the same dates and assignments as the first test. It takes the 15- and 60-second counts from the frozen file. A later return cannot change the original decision. The read stops if the comparison is incomplete, the split is uneven, enrollment changed or the frozen groups cannot fit within the active count.

- **All assigned** compares B with A. Each total keeps every visitor assigned to it, including those who saw the other start. Missing links and game signals can hide returns. The possible range allows every unknown to have returned.
- **Active players** compares B with A only among visitors who acted with control.
- **15 and 60 seconds** each compare players who reached the mark with active players who fell short, pooling both versions. These groups can differ for many reasons. Reaching a mark alone does not prove it made anyone return.

A return is another measured play in that browser from 12 hours to seven days after the first active play. Switching browser, clearing storage or withdrawing permission can hide a return. An instrumented Grand Torque race confirms a return with active input. Other builds, game nights and other games use a play opened in view. Time spent waiting under game night cards does not count. Preview links are excluded.

## When a return signal goes missing

The site sends each return count separately. For example, one day A might show more returns after 15 seconds than returns in all. The report lists affected days and assignments under **Incomplete return counts**. Everyone in that assignment on that day stays in the totals. All their returns are unknown. Some lost signals leave counts that still fit together and cannot be detected this way.

**Back / usable** divides recorded returns by the group total after setting aside those incomplete days for the affected assignments. Each recorded share has a 95% Wilson interval. The possible range uses the full total, including incomplete groups. A lost link in one of those groups counts as unknown only once.

Differences use Newcombe’s 95% interval in percentage points. When the counters disagree, the affected comparisons show no difference estimate. **Too few to tell** also applies when a group is empty, the interval includes zero, more than a fifth of a group is unknown, or the unknowns could erase the difference.
