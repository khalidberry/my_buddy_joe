# Decisions

Short notes on choices that were not obvious, and what would change them.

**Clerk for accounts, not Supabase Auth or WorkOS.** Email verification, password reset and Google sign-in work from the first minute. Supabase's built-in email only reaches the project's own team. WorkOS is the better fit once a clinic needs its own staff login, and that is when we'd move. Clerk touches five files, and the database rules only check a user id.

**The database enforces privacy, not the app.** Row-level security means a bug in our code still can't show one person another's health record.

**Joe never compares gut days by whether medication was taken that day.** These medications work over weeks, so that comparison would look like insight and mislead people. Joe only says whether there is a steady enough record to ask the question.

**Six reasons for a missed day, not one.** Forgetting needs a better cue. Side effects, running out or feeling it's pointless need something else entirely, and a reminder would be the wrong help.

**The AI sorts, it doesn't decide.** It can only choose from the answers a person could tap, and the person confirms before anything is saved. Counts, findings, red flags and care wording never go near it. If it fails, the taps still work, so Joe is never broken by an AI outage.

**Joe asks even when someone types "no blood today".** The word triggers the question, not the meaning. Asking once too often is a small annoyance. Missing it is not.

**Plain HTML controls instead of a component library.** We planned to use shadcn/ui. The screens only needed buttons, text boxes and one file picker, which browsers already make accessible. We'd add a library with the first control that needs one, such as a dialog.

**The reading runs in the browser on saved data.** It's a pure function, so Joe's answer changes the moment someone taps. The server still checks everything before it stores it.

**What an independent review changed.** A fresh AI reviewer with no stake in the code read the logic before we shipped. It found that praise could appear while someone's gut was getting worse, that a help screen could come before the care-team card, and that a failed save could hide a red flag. Each logic fix has a test, and the rules that changed are in `clinical/`.

**After a failed save, Joe asks the database what's true.** Undoing on screen from memory went wrong when two saves overlapped. Red flags are the exception: one stays visible even if saving it failed.

**The roll looks forward from the day you meet Joe.** The first version showed the last 14 days, so a new person opened it to ten blanks from before they'd signed up. That looks like a telling-off, in a product whose first rule is no shame. It now starts with the three days they told Joe about, and only moves once those two weeks are used up.

**Pretend days are a separate thing from real ones.** A new person can't see where two weeks leads, and neither can anyone trying Joe out. Pretend days live in the browser, sit under a banner that says so, and never reach the server. We chose that over demo data, which could end up in someone's health record.

**Voice uses the browser, not another service.** It costs nothing and adds no company we'd have to trust with a recording, though some browsers send the sound to their own maker, and Joe says so. The words land in the same text box, so they get the same red-flag check and the same "is that right?"
