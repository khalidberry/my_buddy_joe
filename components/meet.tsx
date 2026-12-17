"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { clinical } from "@/engine/clinical";
import { helpFor } from "@/engine/repair";
import { type Day, isDaily, type Kind, REASONS, type Reason, type Step } from "@/engine/types";
import { type Meeting, meet, type PlanChoice } from "@/lib/actions";
import {
  BAD_DAY_LINES,
  CODE_NAMES,
  HABITS,
  KIND_CHOICES,
  recallReply,
  STEP_WORDS,
} from "@/lib/copy";
import { addDays, type LocalDate, weekday } from "@/lib/dates";
import { Choices, GUT_CHOICES, Ideas, MEDICATION_CHOICES } from "./choice";
import { Help } from "./help";
import { Bedside } from "./joe/bedside";

type Recall = Pick<Day, "day" | "medication" | "gut">;
type Screen = "name" | "kind" | "habit" | "recall" | "reason" | "help" | "line" | "step";

export function Meet({ today }: { today: LocalDate }) {
  const router = useRouter();
  const [trail, setTrail] = useState<Screen[]>(["name"]);
  const screen = trail[trail.length - 1];
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind | null>(null);
  const [nickname, setNickname] = useState("");
  const [habit, setHabit] = useState("");
  const [recall, setRecall] = useState<Recall[]>(
    [1, 2, 3].map((n) => ({ day: addDays(today, -n), medication: null, gut: null })),
  );
  const [at, setAt] = useState(0);
  const [reason, setReason] = useState<Reason | null>(null);
  const [plans, setPlans] = useState<PlanChoice[]>([]);
  const [line, setLine] = useState("");
  const [saving, setSaving] = useState<"idle" | "busy" | "failed">("idle");

  const daily = kind ? isDaily(kind) : true;
  const it = nickname.trim() || "your medication";
  const missed = recall.some((d) => d.medication === "missed");
  const rough = screen !== "name" && recall.filter((d) => d.gut === "rough").length >= 2;
  const anyRough = recall.some((d) => d.gut === "rough");
  const go = (next: Screen) => setTrail((t) => [...t, next]);
  const back = () => {
    if (screen === "recall" && at > 0) setAt(at - 1);
    else setTrail((t) => t.slice(0, -1));
  };

  const answer = (patch: Partial<Recall>) => {
    const next = recall.map((d, i) => (i === at ? { ...d, ...patch } : d));
    setRecall(next);
    const done = next[at].gut !== null && (!daily || next[at].medication !== null);
    if (!done) return;
    setTimeout(() => {
      if (at < 2) setAt(at + 1);
      else go(next.some((d) => d.medication === "missed") ? "reason" : "line");
    }, 280);
  };

  const finish = async (step: Step | null) => {
    if (!kind) return;
    setSaving("busy");
    const input: Meeting = {
      name,
      kind,
      nickname: nickname || null,
      habit,
      line: line || null,
      step,
      days: recall
        .filter((d) => d.medication !== null || d.gut !== null)
        .map((d) => ({ ...d, reason: d.medication === "missed" ? reason : null })),
      plans,
    };
    try {
      await meet(input);
      router.push("/promise");
    } catch {
      setSaving("failed");
    }
  };

  const when = at === 0 ? "Yesterday" : weekday(recall[at].day);

  return (
    <main
      className="flex min-h-dvh flex-col overflow-hidden"
      data-light={rough ? "rough" : undefined}
    >
      <div className="relative z-10 mx-auto w-full max-w-2xl px-6 pt-6 pb-6 sm:pt-12">
        <button
          type="button"
          onClick={back}
          className={`mb-4 cursor-pointer text-base text-[var(--quiet)] underline underline-offset-4 ${trail.length === 1 ? "invisible" : ""}`}
        >
          Go back
        </button>

        <div key={`${screen}-${at}-${plans.length}`} className="joe-rise">
          {screen === "name" && (
            <form
              className="grid gap-6"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) go("kind");
              }}
            >
              <label className="joe-say" htmlFor="name">
                What do I call you?
              </label>
              <input
                id="name"
                className="joe-write"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="given-name"
                maxLength={60}
                required
              />
              <button type="submit" className="joe-press justify-self-start">
                That's me
              </button>
            </form>
          )}

          {screen === "kind" && (
            <div className="grid gap-6">
              <div>
                <p className="joe-say">{name.trim()}. What have they got you on?</p>
                <p className="mt-2 text-[var(--quiet)]">
                  Say the awkward one. I'm a toilet roll, you can't shock me.
                </p>
              </div>
              <Choices
                label="Type of medication"
                options={KIND_CHOICES.map((k) => ({ value: k.kind, label: k.label }))}
                value={kind}
                onChoose={setKind}
              />
              {kind && (
                <form
                  className="joe-rise grid gap-4"
                  key={kind}
                  onSubmit={(e) => {
                    e.preventDefault();
                    go(isDaily(kind) ? "habit" : "recall");
                    if (!isDaily(kind)) setHabit("take a moment");
                  }}
                >
                  <p className="font-joe text-2xl leading-snug">
                    {KIND_CHOICES.find((k) => k.kind === kind)?.reply}
                  </p>
                  {!daily && (
                    <p className="max-w-prose">
                      Straight with you: I only know how to read daily medications so far. I can
                      keep your gut record between doses, and that's still worth having.
                    </p>
                  )}
                  <label htmlFor="nickname">
                    Want a code name for it? I'll never call it anything else.
                  </label>
                  <Ideas ideas={CODE_NAMES} value={nickname} onPick={setNickname} />
                  <input
                    id="nickname"
                    className="joe-write"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Or your own"
                    maxLength={40}
                  />
                  <button type="submit" className="joe-press justify-self-start">
                    {nickname.trim() ? "Call it that" : "No code name"}
                  </button>
                </form>
              )}
            </div>
          )}

          {screen === "habit" && (
            <form
              className="grid gap-6"
              onSubmit={(e) => {
                e.preventDefault();
                if (habit.trim()) go("recall");
              }}
            >
              <div>
                <p className="joe-say">What do you do every day, even on the bad ones?</p>
                <p className="mt-2 text-[var(--quiet)]">
                  Pick one that's already near the time you take {it}. I'll hang one on the other.
                </p>
              </div>
              <Choices
                label="Daily habit"
                options={HABITS.map((h) => ({ value: h, label: h[0].toUpperCase() + h.slice(1) }))}
                value={habit as (typeof HABITS)[number]}
                onChoose={setHabit}
              />
              <label htmlFor="habit">Or something else. “Every day I…”</label>
              <input
                id="habit"
                className="joe-write"
                value={(HABITS as readonly string[]).includes(habit) ? "" : habit}
                onChange={(e) => setHabit(e.target.value)}
                placeholder="lock the front door"
                maxLength={80}
              />
              <button type="submit" className="joe-press justify-self-start">
                Use that
              </button>
            </form>
          )}

          {screen === "recall" && (
            <div className="grid gap-5">
              <div>
                <p className="joe-say">{when}. How did it go?</p>
                <p className="mt-2 text-[var(--quiet)]">Roughly is fine. {at + 1} of 3.</p>
              </div>
              {daily && (
                <div className="grid gap-2.5">
                  <p>{nickname.trim() || "The medication"}</p>
                  <Choices
                    label={`${when}, medication`}
                    options={MEDICATION_CHOICES}
                    value={recall[at].medication}
                    onChoose={(medication) => answer({ medication })}
                  />
                </div>
              )}
              <div className="grid gap-2.5">
                <p>Your gut</p>
                <Choices
                  label={`${when}, gut`}
                  options={GUT_CHOICES}
                  value={recall[at].gut}
                  onChoose={(gut) => answer({ gut })}
                />
              </div>
            </div>
          )}

          {screen === "reason" && (
            <div className="grid gap-6">
              <div>
                <p className="joe-say">{recallReply(recall)}</p>
                <p className="mt-3 text-xl">So what was really going on when you missed it?</p>
              </div>
              <Choices
                label="What was going on"
                options={REASONS.map((r) => ({
                  value: r,
                  label: clinical.missedDays.reasons[r].label,
                }))}
                onChoose={(r) => {
                  setReason(r);
                  go("help");
                }}
              />
            </div>
          )}

          {screen === "help" && reason && (
            <Help
              help={helpFor(reason, habit, plans, clinical, anyRough)}
              onAccept={(cue) => {
                setPlans([...plans, { cueId: cue.id, status: "active" }]);
                go("line");
              }}
              onReject={(cue) => setPlans([...plans, { cueId: cue.id, status: "rejected" }])}
              onDone={() => go("line")}
            >
              {reason === "other" && (
                <p className="max-w-prose text-lg">
                  Once you're in, there's a box where you can tell me in your own words.
                </p>
              )}
            </Help>
          )}

          {screen === "line" && (
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                go("step");
              }}
            >
              <div>
                {!missed && <p className="mb-3 text-xl">{recallReply(recall)}</p>}
                <p className="joe-say">Write one line for yourself on a bad day.</p>
                <p className="mt-2 max-w-prose text-[var(--quiet)]">
                  I'll keep it safe and hand it back when you need it. It works better coming from
                  you than from a toilet roll.
                </p>
              </div>
              <Ideas ideas={BAD_DAY_LINES} value={line} onPick={setLine} />
              <label className="sr-only" htmlFor="line">
                Your line
              </label>
              <textarea
                id="line"
                className="joe-write min-h-24"
                value={line}
                onChange={(e) => setLine(e.target.value)}
                placeholder="Or your own"
                maxLength={200}
              />
              <button type="submit" className="joe-press justify-self-start">
                {line.trim() ? "Keep it safe" : "Not today"}
              </button>
            </form>
          )}

          {screen === "step" && (
            <div className="grid gap-6">
              <div>
                <p className="joe-say">Last one. Want to build a small habit too?</p>
                <p className="mt-2 max-w-prose text-[var(--quiet)]">
                  {daily ? `It's separate from ${it}. ` : ""}Pick one and I'll ask how it went on
                  your better days. Skip it if you've enough going on.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {(Object.keys(STEP_WORDS) as Step[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="joe-choice"
                    disabled={saving === "busy"}
                    onClick={() => finish(s)}
                  >
                    {STEP_WORDS[s].label}
                  </button>
                ))}
                <button
                  type="button"
                  className="joe-choice"
                  disabled={saving === "busy"}
                  onClick={() => finish(null)}
                >
                  Skip it
                </button>
              </div>
              <p aria-live="polite">
                {saving === "busy" && "Writing that down…"}
                {saving === "failed" &&
                  "That didn't save. Your answers are still here, so tap one again."}
              </p>
            </div>
          )}
        </div>
      </div>
      <Bedside smile={Math.min(0.9, 0.2 + trail.length * 0.08)} rough={rough} />
    </main>
  );
}
