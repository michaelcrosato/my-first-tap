# Did more players return?

Run the follow-up after the [fixed comparison](measures.md#fix-one-test-before-it-starts) has produced `private/52in1/compare.json`.

```sh
node adapters/52in1/follow-up.mjs
```

If it is too soon, the command gives the next UTC date and reads no live results. The last arrival day must close. Allow one day for play to start and a full week for a return. Run it before the earliest day leaves the 90-day history. Open `private/52in1/follow-up.html`. Later runs use the saved `follow-up.json`. Keep both files private with their original comparison.

The report checks the same dates and assignments as the first test. It takes the 15- and 60-second counts from the frozen file. A later return cannot change the original decision. An incomplete comparison, an uneven split or conflicting daily counts stops the read.

- **All assigned** compares B with A. Each group keeps every visitor assigned to it, including those who saw the other start. The share is recorded returns divided by everyone assigned. Missing links and game signals can hide returns. The possible range allows every unknown to have returned.
- **Active players** compares B with A only among visitors who acted with control.
- **15 and 60 seconds** each compare players who reached the mark with active players who fell short, pooling both versions. These groups can differ for many reasons. Reaching a mark alone does not prove it made anyone return.

A return is another measured play in that browser from 12 hours to seven days after the first active play. Switching browser, clearing storage or withdrawing permission can hide a return. An instrumented Grand Torque race confirms a return with active input. Other builds, game nights and other games use a play opened in view. Time spent waiting under game night cards does not count. Preview links are excluded.

Each recorded share has a 95% Wilson interval. Differences use Newcombe’s 95% interval in percentage points. **Too few to tell** means a group is empty, the interval includes zero, more than a fifth of a group is unknown, or the unknowns could erase the difference.
