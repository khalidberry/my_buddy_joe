"use client";
import Link from "next/link";
import { useState } from "react";
import { clinical } from "@/engine/clinical";
import { nextQuestion } from "@/engine/next-question";
import { careAlert, careKey } from "@/engine/red-flags";
import { cueText, helpFor } from "@/engine/repair";
import { blankDay, FLAGS, type Flag, isDaily, REASONS, type Reason } from "@/engine/types";
import { STEP_WORDS } from "@/lib/copy";
import { type LocalDate, weekday } from "@/lib/dates";
import type { Record } from "@/lib/record";
import { AskSomeone } from "./ask-someone";
import { CareCard } from "./care-card";
import { Choices, GUT_CHOICES, MEDICATION_CHOICES } from "./choice";
import { Help } from "./help";
import { Icon } from "./icons";
import { Bedside } from "./joe/bedside";
import { Meal } from "./meal";
import { OwnWords } from "./own-words";
import { TopBar } from "./top-bar";
import { useRecord, useToday } from "./use-record";

/** Things Joe is in the middle of, before he moves to the next question. */
type Aside =
  | { is: "help"; reason: Reason }
  | { is: "unsure" }
  | { is: "flags"; day: LocalDate; picked: Flag[]; helpWith?: Reason }
  | { is: "words"; day: LocalDate }
  | { is: "meal" }
  | null;

export function Today({ initial, serverToday }: { initial: Record; serverToday: LocalDate }) {
  const today = useToday(serverToday);
  const { record, logDay, choose, failed } = useRecord(initial);
  const { person, days, plans } = record;
  // Tied to the day, so nothing waved away today stays hidden tomorrow.
  const [waved, setWaved] = useState<{ day: LocalDate; what: string }[]>([]);
  const seen = waved.filter((w) => w.day === today).map((w) => w.what);
  const [aside, setAside] = useState<Aside>(null);
  const [said, setSaid] = useState<string | null>(null);

  const find = (day: LocalDate) => days.find((d) => d.day === day) ?? blankDay(day);
  const now = find(today);
  const rough = now.gut === "rough" || careAlert(days, today, clinical) !== null;
  const it = person.nickname ?? "your medication";
  const q = nextQuestion(
    { days, plans, kind: person.kind, step: person.step, today, joined: person.joined, seen },
    clinical,
  );
  const see = (what: string) => setWaved((w) => [...w, { day: today, what }]);
  const say = (line: string | null) => setSaid(rough ? null : line);
  const active = plans.find((p) => p.status === "active");
  const plan = active && cueText(active.cueId, person.habit, clinical);
  const lastCueReason =
    [...days]
      .reverse()
      .find((d) => d.reason && clinical.missedDays.reasons[d.reason].help === "cue")?.reason ??
    "forgot";

  const answerMedication = (day: LocalDate, medication: "taken" | "missed" | "unsure") => {
    logDay({ day, medication });
    if (medication === "unsure") setAside({ is: "unsure" });
    say(medication === "taken" ? "Five seconds. Done. That's the whole trick." : null);
  };

  const repair = (reason: Reason, done: () => void) => (
    <Help
      help={helpFor(reason, person.habit, plans, clinical, rough)}
      onAccept={(cue) => {
        choose({ cueId: cue.id, status: "active" });
        if (active) choose({ cueId: active.cueId, status: "broken" });
        say("Good. New plan. The old one had its chance.");
        done();
      }}
      onReject={(cue) => choose({ cueId: cue.id, status: "rejected" })}
      onDone={done}
    >
      {clinical.missedDays.reasons[reason].help === "record" && (
        <Link href="/answer" className="underline underline-offset-4">
          See what you've built so far
        </Link>
      )}
    </Help>
  );

  let body: React.ReactNode;
  let key: string;
  if (aside?.is === "flags") {
    key = "flags";
    body = (
      <div className="grid gap-5">
        <p className="joe-say">
          {aside.day === today ? "Any of these today?" : `Any of these on ${weekday(aside.day)}?`}
        </p>
        <fieldset className="flex flex-wrap gap-2.5">
          <legend className="sr-only">Worrying symptoms</legend>
          {FLAGS.map((f) => (
            <button
              key={f}
              type="button"
              className="joe-choice"
              aria-pressed={aside.picked.includes(f)}
              onClick={() =>
                setAside({
                  is: "flags",
                  day: aside.day,
                  helpWith: aside.helpWith,
                  picked: aside.picked.includes(f)
                    ? aside.picked.filter((x) => x !== f)
                    : [...aside.picked, f],
                })
              }
            >
              {clinical.redFlags.flags[f].label}
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className="joe-press justify-self-start"
          onClick={() => {
            logDay({ day: aside.day, flags: aside.picked });
            // A red flag goes straight to the care card. Help with the plan can wait.
            const calm = aside.picked.length === 0 && aside.helpWith;
            setAside(calm ? { is: "help", reason: calm } : null);
          }}
        >
          {aside.picked.length > 0 ? "Yes, that" : "None of those"}
        </button>
      </div>
    );
  } else if (aside?.is === "words") {
    key = "words";
    const { day } = aside;
    body = (
      <OwnWords
        title={day === today ? "Go on then. How did it go?" : `How did ${weekday(day)} go?`}
        daily={isDaily(person.kind)}
        known={find(day)}
        onClose={() => setAside(null)}
        onFlags={(flags) => {
          logDay({ day, flags: [...new Set([...find(day).flags, ...flags])] });
          setAside(null);
        }}
        onHeard={(heard, askedAboutFlags) => {
          logDay({
            day,
            ...(heard.medication && { medication: heard.medication }),
            ...(heard.gut && { gut: heard.gut }),
            ...(heard.reason && { reason: heard.reason }),
            ...(heard.foods.length > 0 && {
              meals: [...new Set([...find(day).meals, ...heard.foods])].slice(0, 20),
            }),
          });
          setSaid(null);
          const helpWith = heard.reason ?? undefined;
          if (heard.gut === "rough" && !askedAboutFlags) {
            setAside({ is: "flags", day, picked: find(day).flags, helpWith });
          } else if (helpWith) setAside({ is: "help", reason: helpWith });
          else setAside(heard.medication === "unsure" ? { is: "unsure" } : null);
        }}
      />
    );
  } else if (aside?.is === "meal") {
    key = "meal";
    body = (
      <Meal
        meals={now.meals}
        onClose={() => setAside(null)}
        onSave={(meals) => {
          logDay({ day: today, meals });
          say("On the sheet. No notes from me.");
          setAside(null);
        }}
      />
    );
  } else if (aside?.is === "unsure") {
    const { who, text, note } = clinical.wording.questions.unsure;
    key = "unsure";
    body = (
      <div className="grid gap-5">
        <p className="joe-say">Not sure is fine. I won't count it as a miss.</p>
        <AskSomeone who={who} text={text} note={note} />
        <button
          type="button"
          className="joe-press justify-self-start"
          onClick={() => setAside(null)}
        >
          Okay
        </button>
      </div>
    );
  } else if (aside?.is === "help") {
    key = `help-${aside.reason}-${plans.length}`;
    body = repair(aside.reason, () => setAside(null));
  } else if (q.ask === "care") {
    key = "care";
    const { alert } = q;
    const { flagDay } = alert;
    body = (
      <CareCard
        alert={alert}
        onSeen={() => see(careKey(alert))}
        onMistake={flagDay ? () => logDay({ day: flagDay, flags: [] }) : undefined}
      />
    );
  } else if (q.ask === "yesterday") {
    key = "yesterday";
    const daily = isDaily(person.kind);
    body = (
      <div className="grid gap-5">
        <div>
          <p className="joe-say">Yesterday's blank. Do you remember it?</p>
          <p className="mt-2 text-[var(--quiet)]">
            No trouble if you don't. I'm just glad you're back.
          </p>
        </div>
        {daily ? (
          <Choices
            label="Yesterday, medication"
            options={MEDICATION_CHOICES}
            onChoose={(m) => answerMedication(q.day, m)}
          />
        ) : (
          <Choices
            label="Yesterday, gut"
            options={GUT_CHOICES}
            onChoose={(gut) => logDay({ day: q.day, gut })}
          />
        )}
        <button
          type="button"
          className="joe-link justify-self-start"
          onClick={() => see("yesterday")}
        >
          Leave it blank
        </button>
      </div>
    );
  } else if (q.ask === "reason") {
    key = `reason-${q.day}`;
    body = (
      <div className="grid gap-5">
        <div>
          <p className="joe-say">What was really going on?</p>
          <p className="mt-2 text-[var(--quiet)]">
            About {q.day === today ? "today" : weekday(q.day)}. The real reason gets you the right
            help.
          </p>
        </div>
        <Choices
          label="What was going on"
          options={REASONS.map((r) => ({ value: r, label: clinical.missedDays.reasons[r].label }))}
          onChoose={(reason) => {
            logDay({ day: q.day, reason });
            const explain = clinical.missedDays.reasons[reason].help === "words";
            setAside(explain ? { is: "words", day: q.day } : { is: "help", reason });
          }}
        />
        <button
          type="button"
          className="joe-link justify-self-start"
          onClick={() => see(`reason:${q.day}`)}
        >
          Rather not say
        </button>
      </div>
    );
  } else if (q.ask === "medication") {
    key = "medication";
    body = (
      <div className="grid gap-5">
        <div>
          <p className="joe-say">
            {q.slippery ? `It's ${weekday(today)}, the day plans slip.` : `${person.name}.`}{" "}
            {it[0].toUpperCase() + it.slice(1)}. Did it happen?
          </p>
          {plan && <p className="mt-3 max-w-prose text-[var(--quiet)]">The plan: {plan}</p>}
        </div>
        <Choices
          label="Today, medication"
          options={MEDICATION_CHOICES}
          onChoose={(m) => answerMedication(today, m)}
        />
        <p className="text-[var(--quiet)]">
          Not yet? Come back when it has. I'm not going anywhere.
        </p>
      </div>
    );
  } else if (q.ask === "gut") {
    key = "gut";
    body = (
      <div className="grid gap-5">
        <p className="joe-say">And how's the gut today?</p>
        <Choices
          label="Today, gut"
          options={GUT_CHOICES}
          onChoose={(gut) => {
            logDay({ day: today, gut });
            setSaid(gut === "good" ? "A good one. Write that down. Oh, I just did." : null);
            if (gut === "rough") setAside({ is: "flags", day: today, picked: now.flags });
          }}
        />
      </div>
    );
  } else if (q.ask === "new_plan") {
    key = `plan-${plans.length}`;
    body = repair(lastCueReason, () => see("new_plan"));
  } else if (q.ask === "step") {
    const words = STEP_WORDS[q.step];
    key = "step";
    body = (
      <div className="grid gap-5">
        <p className="joe-say">{words.ask}</p>
        <Choices
          label={words.label}
          options={[
            { value: "yes", label: "Yes" },
            { value: "no", label: "Not today" },
          ]}
          onChoose={(a) => {
            logDay({ day: today, stepDone: a === "yes" });
            say(a === "yes" ? words.yes : words.no);
          }}
        />
      </div>
    );
  } else if (rough) {
    key = "rest";
    body = (
      <div className="grid gap-5">
        <p className="joe-say">That's all I need. Go easy today.</p>
        {person.line && (
          <div>
            <p className="text-[var(--quiet)]">You left yourself a note:</p>
            <p className="mt-2 bg-paper p-5 font-joe text-2xl leading-snug text-ink">
              {person.line}
            </p>
          </div>
        )}
      </div>
    );
  } else {
    key = "done";
    body = (
      <div className="grid gap-5">
        <div>
          <p className="joe-say">That's today done.</p>
          <p className="mt-2 text-lg">Now go and do literally anything else.</p>
        </div>
        {plan && active && (
          <div className="max-w-prose border-y-2 border-dashed border-[var(--line)] py-4">
            <p className="text-[var(--quiet)]">The plan</p>
            <p className="mt-1 font-joe text-xl leading-snug">{plan}</p>
            <button
              type="button"
              className="joe-link"
              onClick={() => {
                choose({ cueId: active.cueId, status: "broken" });
                setWaved((w) => w.filter((x) => x.what !== "new_plan"));
              }}
            >
              This isn't working
            </button>
          </div>
        )}
        <Link href="/answer" className="joe-press justify-self-start">
          See the roll
        </Link>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-dvh flex-col overflow-hidden"
      data-light={rough ? "rough" : undefined}
    >
      <TopBar here="today" />
      <main className="relative z-10 mx-auto w-full max-w-2xl px-6 pt-8 pb-6">
        <div aria-live="polite">
          {said && !rough && !aside && <p className="joe-rise mb-4 text-xl">{said}</p>}
          {failed && (
            <p className="mb-4 bg-paper p-3 text-ink">
              That didn't save. Check your connection and tap it again.
            </p>
          )}
        </div>
        <div key={key} className="joe-rise">
          {body}
        </div>
        {!aside && q.ask !== "care" && (
          <section
            className="mt-8 flex flex-col items-start gap-x-7 gap-y-1.5 sm:flex-row sm:flex-wrap"
            aria-label="More ways to tell Joe"
          >
            <button
              type="button"
              className="joe-tool"
              onClick={() => setAside({ is: "words", day: q.ask === "yesterday" ? q.day : today })}
            >
              <span>
                <Icon name="pencil" size={18} />
              </span>
              Say it in my own words
            </button>
            {!rough && (
              <button type="button" className="joe-tool" onClick={() => setAside({ is: "meal" })}>
                <span>
                  <Icon name="camera" size={18} />
                </span>
                Snap a meal
              </button>
            )}
            <button
              type="button"
              className="joe-note"
              onClick={() => setAside({ is: "flags", day: today, picked: now.flags })}
            >
              Something's worrying me…
            </button>
          </section>
        )}
      </main>
      <Bedside smile={now.medication === "taken" ? 0.85 : 0.35} rough={rough} />
    </div>
  );
}
