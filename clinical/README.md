# The clinicians' folder

Everything medical that Joe says or decides comes from this folder. You don't need to read any code to review it.

**Status: nothing here has been clinically reviewed yet.** The numbers are placeholders chosen by the product team, and the app tells people so.

| File | What to check |
|---|---|
| `reading.yaml` | How many days count as a hint or a pattern, what "steady" means, and what Joe says for each finding |
| `red-flags.yaml` | What sends someone to their care team, and the words on that card |
| `missed-days.yaml` | Why people miss a day, and the help each reason leads to |
| `wording.yaml` | Questions Joe suggests asking a pharmacist or GI team |
| `boundaries.yaml` | What Joe must never say |
| `cases.yaml` | Worked examples. If a rule changes, these show what changes with it |

## How to approve a file

1. Read it, and edit anything you disagree with. Plain text is fine.
2. Fill in the `review` section at the top: set `status` to `approved`, and add your name and the date.
3. Run `bun run clinical --stamp`, or ask an engineer to. It records a fingerprint of exactly what you approved.

If anyone changes an approved file afterwards, the tests fail until it is approved again.

## Open questions for a reviewer

- Is 80% of known days a fair line for "steady" across these medications?
- Are 14 days a useful window, given that many of these drugs take weeks or months to work?
- Is three rough days in a row the right point to suggest calling the GI team?
- Which red flags are missing?
