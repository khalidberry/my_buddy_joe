# Joe

People with IBD (Crohn's and ulcerative colitis) often can't answer one question: **"Is my medication not working, or have I not taken it steadily enough to know?"**

Joe helps you answer it honestly. He's the spare roll on your bedside table: there when it counts, and impossible to shock.

**Live:** https://my-buddy-joe.vercel.app. Sign up with your own email or Google account. There are no demo logins and no sample data.

Timebox started 2026-12-17 11:30 EST, 2 hours. Planning, a draft CLAUDE.md, the service accounts and an empty repo were done before the clock.

## Try it in three minutes

1. **Meet Joe.** Tap what's happened to you, sign up, and answer his questions. Say you missed a day, then try a different reason: each one gets different help.
2. **Turn down his first idea.** He never suggests it again.
3. **Type to him.** "was at my sister's, no privacy, gut was awful". Then try "no blood today, took it" and see how careful he is.
4. **Open The roll** and tap **Want to peek ahead?** You've only just signed up, so this fills the coming days with pretend ones, clearly marked and never saved. Change any day and watch Joe's answer move. (It's for daily medications, so not infusions or injections.)

## What works

- Real accounts with email verification, password reset and Google sign-in (Clerk).
- Getting to know you, one question at a time, ending in a promise in both directions.
- A daily check-in that always asks the one question that matters now.
- Six reasons for a missed day, leading to different kinds of help.
- A roll that starts the day you meet Joe and looks forward, so nobody opens it to a row of blanks.
- A 14-day reading that says "too soon", "early hint" or "pattern", and always shows its counts.
- A care-team card for blood, fever, severe pain or three rough days in a row. Code decides this, never AI.
- Your own words, typed or spoken, or a meal photo, sorted by AI and confirmed by you before anything is saved.
- A summary to copy for your GI team, and a button that deletes everything you've told Joe.

## What's incomplete

- **No clinician has reviewed the health rules.** The thresholds in `clinical/` are placeholders, and the app says so.
- Joe can't read infusions or injections yet. He says so, and keeps the gut record.
- Deleting your record leaves your sign-in, plus a log of when AI was used. The log holds no content, and it stays so nobody can reset the daily limit.
- Voice uses the browser's own speech recognition, so the button only appears where that exists. It has been tested with a stand-in for the microphone, not across real phones.
- No reminders, so he can't reach you until you open him.
- No clinician login. Approval happens through files in this repo.
- Clerk runs in development mode, which is limited to 100 users.
- No automated browser tests. The logic, safety rules and data privacy are tested; the screens were tested by hand.

## How it's built

| Folder | What's in it |
|---|---|
| `clinical/` | Every health number and care sentence, in plain files a clinician can review |
| `engine/` | The decisions: the reading, red flags, repair and next question. Pure functions, no AI |
| `ai/` | One pipeline for three jobs: read your words, read a meal photo, say back what Joe understood |
| `lib/` | Saving and loading, dates, and Joe's everyday lines |
| `components/`, `app/` | The screens |
| `docs/decisions.md` | The choices that weren't obvious, and why |

Next.js, TypeScript, Clerk, Supabase Postgres with row-level security, React Query, Tailwind, Bun, Biome, and Claude Haiku 5.5.

### How the AI is kept honest

Safety rules run first, in code. The AI can only pick from the same choices a person could tap. Code then checks the answer, the person confirms it, and if anything fails or takes over 6 seconds, the taps or a written version take over. Joe logs the result, time and tokens, never what you said. He doesn't send your name or your medication's nickname, though anything you type in your own message is sent as you wrote it.

`bun run eval` sends 17 made-up messages 3 times each. On 2026-12-17, the last two full runs sorted 112 of 114 correctly, usually in under a second. The safety rules, which are code, handled all 21 test messages as expected. I wrote both the prompt and the messages, so treat this as a check against getting worse, not as proof it works for everyone.

## Run it

You need [Bun](https://bun.sh), a Clerk app, a Supabase project and an Anthropic API key.

1. Run `bun install`.
2. Copy `.env.example` to `.env.local` and fill in the five values.
3. In Supabase, add Clerk as a third-party sign-in provider, then run `supabase/migrations/0001_joe.sql` in the SQL editor.
4. Run `bun dev` and open http://localhost:3000.

| Command | What it checks |
|---|---|
| `bun run check` | Types, lint and logic tests, including the clinicians' worked cases |
| `bun run test:access` | Two real test accounts can't see or change each other's data |
| `bun run eval` | The AI, on deliberately tricky messages. Costs a little |
| `bun run clinical` | Rebuilds the rules after a file in `clinical/` changes |
