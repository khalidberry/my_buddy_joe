# Decisions

Short notes on choices that were not obvious, and what would change them.

**Clerk for accounts, not Supabase Auth or WorkOS.** Email verification, password reset and Google sign-in work from the first minute. Supabase's built-in email only reaches the project's own team. WorkOS is the better fit once a clinic needs its own staff login, and that is when we'd move. Clerk touches five files, and the database rules only check a user id.

**The database enforces privacy, not the app.** Row-level security means a bug in our code still can't show one person another's health record.

**Joe never compares gut days by whether medication was taken that day.** These medications work over weeks, so that comparison would look like insight and mislead people. Joe only says whether there is a steady enough record to ask the question.

**Six reasons for a missed day, not one.** Forgetting needs a better cue. Side effects, running out or feeling it's pointless need something else entirely, and a reminder would be the wrong help.

**The AI sorts, it doesn't decide.** It can only choose from the answers a person could tap, and the person confirms before anything is saved. Counts, findings, red flags and care wording never go near it. If it fails, the taps still work, so Joe is never broken by an AI outage.

**Joe asks even when someone types "no blood today".** The word triggers the question, not the meaning. Asking once too often is a small annoyance. Missing it is not.

**Plain HTML controls instead of a component library.** We planned to use shadcn/ui. The screens only needed buttons, text boxes and one file picker, which browsers already make accessible. We'd add a library with the first control that needs one, such as a dialog.

**The reading runs in the browser on saved data.** It's a pure function, so Joe's answer changes the moment someone taps, and goes back if the save fails. The server still checks everything before it stores it.
