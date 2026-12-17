# Joe

Joe helps someone with IBD keep a routine that survives real life, and answer one question honestly: "Is my medication not working, or have I not taken it steadily enough to know?"

Joe is the spare roll: a toilet roll on your bedside table who is there when it counts and can't be shocked.

## Product rules

- What someone tells Joe changes what happens next. Never build only a happy path.
- Joe always asks the one question that matters now. No blank forms.
- Never compare gut days by whether medication was taken that day. These medications work over weeks.
- No verdict on a drug. No advice on dose or timing.
- "Not sure" is unknown, never missed. Always show the counts behind a statement.
- A miss is a problem with the plan, not the person. No streaks, no scores.
- Red flags are decided by code, before any AI call.
- No jokes on a rough day or beside a red flag.
- No seeded data in anyone's account.

## Architecture

- Next.js App Router, strict TypeScript, Tailwind, Bun, Biome.
- Clerk for accounts. Supabase Postgres for data, with row-level security on every table.
- `clinical/` is the single source of truth for clinical numbers and care wording. Nothing clinical is hard-coded elsewhere.
- `engine/` is pure: no I/O and no clock. Dates are passed in as the user's local date.
- `ai/` is one pipeline: fixed output format, checks in code, the person confirms, plain fallback. Log model, result, time and tokens, never content.

## Working agreement

- Commit each slice once types, lint and tests pass: `type: what — why`.
- Never squash, rebase, amend or force-push. Never commit or print secrets.
- This repo is public. No private notes, real health data or personal details.
