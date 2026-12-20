# Reviews of 20 December 2026

Five AI models reviewed First Tap on 20 December 2026, at the owner's request. A sixth, GPT-6.3 Astra, was stopped part
way on the owner's word. The reports below describe the versions listed. The [screen decisions](../../docs/ui-review.md)
and [code and audit decisions](../../docs/code-review.md) record the checks, fixes and reasons for declining some
suggestions. See the [plan](../../PLAN.md#decisions) for the current decisions.

| Review | Model | What it looked at | Version | Findings: high · medium · low |
| --- | --- | --- | --- | --- |
| [Full review](gemini-full.md) | Gemini 4 Carbon High | everything; it ran the code | `f8802f7` | 7 · 8 · 5 |
| [Full review](opus-full.md) | Claude Opus 5.5, max effort | everything; it ran the code | `f8802f7` | 2 · 6 · 8 |
| [Audit](fable-audit.md) | Claude Fable 5.2, max effort | whether what First Tap claims is true; it ran the code | `f8802f7` | 2 · 5 · 6 |
| [UI review](muse-ui.md) | MetaMuse 1.3, max effort | the screens and the words, from pictures | `ce3b6a2` | 1 · 5 · 3 |
| [UI review](grok-ui.md) | Grok 4.7 | the screens and the words, from pictures | `ce3b6a2` | 5 · 9 · 0 |
| [UI review of the new screens](muse-ui-new-screens.md) | MetaMuse 1.3, max effort | Game builds, the two-person test and what changed, from pictures | `7e55b44` | 1 · 4 · 2 |

## How they were run

- Each model worked alone in its own copy of the repository, at the version in the table. None saw another's review.
- The full reviewers and the auditor also had copies of the 52in1 files that send, store and serve the counts, and could
  run 52in1's own counting tests on a made-up database. That code is private, so the reviews name its files and don't
  quote it. Nobody opened 52in1.com.
- MetaMuse and Grok saw only the README, the docs and pictures of every screen, at phone size (390 x 844) and desktop
  size (1280 x 800). Every number in the pictures is made up.
- What each was asked: [the full review](briefs/full.md), [the audit](briefs/audit.md) and [the UI
  review](briefs/ui.md). Each was told what is already decided, and not to argue with it.

## Since then

First Tap moved on while they worked, so check each finding on `main` before acting on it. After `f8802f7`:

- `ce3b6a2` Guide players through Night Lights, explain results and document dashboard feedback
- `ecd199b` Compare screenshots by game build and let two teammates take separate turns
- `265a3d4` Apply the dashboard feedback audit and keep practice results and build credits current
- `7e55b44` Add MetaMuse's and Grok's UI reviews for box-2 to check
- `00f2986` Protect private team notes across tabs and review changed wording before import
- `32a4d1e` Add MetaMuse's second UI review, of the build gallery and two-person test
- `1e63921` Add Gemini 4 Carbon's full review for box-2 to check
- `c55f427` Make phone comparisons, timing and private review controls clear after 30 screen checks
- `aa2a2f3` Add Claude Opus 5.5's full review for box-2 to check
- `347b12b` Preserve unseen outcomes and late counters, harden study imports and support games without countdowns
- `3c962b6` Compare predicted actions, visualize the sample journey and prepare team rehearsals
- `73c6e16` Distinguish later race starts, protect missing outcomes and rehearse the two phone views
- `7fd1849` Take GPT-6.3 Astra's review out of the index

52in1 changed some of the files the reviewers read, after the copy they had (`527e0513`):

- `6af4ec84` Keep driving measurable after a hidden load and count game-night returns in view
- `c52473c8` Distinguish a different start on reopening and test which controls survive countdowns

## Pictures

A review that names a picture means the file of that name under `pictures/` and the version it reviewed. Only the
pictures a review names are here.

## When every finding is settled

Write what was kept and what was turned down in PLAN.md's *Decisions*, then delete this folder. Git keeps it.
