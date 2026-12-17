"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { clinical } from "@/engine/clinical";
import { read } from "@/engine/reading";
import { type Pretend, pretendAhead, rollDates } from "@/engine/sheets";
import { summary } from "@/engine/summary";
import { blankDay, type Day, isDaily, REASONS } from "@/engine/types";
import { type DayPatch, forgetMe } from "@/lib/actions";
import { type LocalDate, weekday } from "@/lib/dates";
import type { Record } from "@/lib/record";
import { AskSomeone } from "./ask-someone";
import { GUT_CHOICES, MEDICATION_CHOICES } from "./choice";
import { Icon } from "./icons";
import { WallRoll } from "./joe/wall-roll";
import { TopBar } from "./top-bar";
import { changeDay, useRecord, useToday } from "./use-record";

const STORIES: { value: Pretend; label: string }[] = [
  { value: "rough", label: "I take it every day, still rough" },
  { value: "calm", label: "I take it every day, calmer gut" },
  { value: "weekends", label: "I miss the weekends" },
];

const MED_WORDS = { taken: "Took it", missed: "Missed it", unsure: "Not sure" } as const;

/** Shape carries the meaning, so it reads without colour. */
function Mark({ day, size = 18, toCome }: { day: Day; size?: number; toCome?: boolean }) {
  if (toCome) {
    return (
      <svg viewBox="0 0 20 28" width={size} height={size * 1.4} aria-hidden="true">
        <circle cx="10" cy="9" r="2.2" fill="#d3bd98" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 28" width={size} height={size * 1.4} aria-hidden="true">
      {day.medication === "taken" && <circle cx="10" cy="9" r="7" fill="#2f7d6b" />}
      {day.medication === "missed" && (
        <circle cx="10" cy="9" r="6" fill="none" stroke="#2f7d6b" strokeWidth="2.5" />
      )}
      {day.medication === "unsure" && (
        <path
          d="M6.5,6 a3.6,3.6 0 1 1 4.6,3.6 q-1.1,.5 -1.1,2 M10,15 v.5"
          fill="none"
          stroke="#2f7d6b"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {day.medication === null && <path d="M7,9 h6" stroke="#b9a58a" strokeWidth="2.5" />}
      {day.gut === "rough" && (
        <path
          d="M2,23 q4,-6 8,0 t8,0"
          fill="none"
          stroke="#b8604b"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {(day.gut === "good" || day.gut === "okay") && (
        <path d="M3,23 h14" stroke="#b9a58a" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function Roll({ initial, serverToday }: { initial: Record; serverToday: LocalDate }) {
  const router = useRouter();
  const today = useToday(serverToday);
  const { record, logDay, failed } = useRecord(initial);
  const [open, setOpen] = useState<LocalDate | null>(null);
  const [leaving, setLeaving] = useState<"no" | "sure" | "busy" | "failed">("no");
  const { person, days } = record;
  const daily = isDaily(person.kind);
  // Pretend days live only here. They are never sent or saved.
  const [pretend, setPretend] = useState<Day[] | null>(null);
  const real = rollDates(today, person.joined, clinical.reading.window_days).map(
    (day) => days.find((d) => d.day === day) ?? blankDay(day),
  );
  const sheets = pretend ?? real;
  const lastDay = sheets[sheets.length - 1].day;
  const toCome = real.filter((d) => d.day > today).length;
  const reading = read(pretend ?? days, pretend ? lastDay : today, person.kind, clinical);
  const edit = (patch: DayPatch) =>
    pretend ? setPretend(changeDay(pretend, patch)) : logDay(patch);
  const c = reading.counts;
  const smile = {
    steady_calm: 1,
    steady_unsettled: 0.3,
    steady_rough: 0.3,
    routine_first: 0.35,
    too_early: 0.45,
    not_daily: 0.4,
  };

  const forget = async () => {
    setLeaving("busy");
    try {
      await forgetMe();
      router.push("/");
    } catch {
      setLeaving("failed");
    }
  };

  return (
    <div className="joe-tiles min-h-dvh overflow-hidden pb-16">
      {pretend && (
        <div className="sticky top-0 z-30 bg-lamp px-6 py-3 text-ink">
          <div className="mx-auto flex max-w-lg flex-wrap items-center justify-between gap-x-4">
            <p className="font-bold">Just pretending. None of this is saved.</p>
            <button
              type="button"
              className="joe-link"
              onClick={() => {
                setPretend(null);
                setOpen(null);
              }}
            >
              Back to my real roll
            </button>
          </div>
        </div>
      )}
      <TopBar here="answer" />
      <main className="mx-auto w-full max-w-lg px-4 pt-6">
        <WallRoll smile={smile[reading.finding]} />
        <div className="mx-[9.5%] -mt-3 text-ink">
          <section className="joe-sheet" aria-live="polite">
            {reading.stage === "early_hint" && reading.finding !== "too_early" && (
              <p className="text-base font-bold text-[#8a4433]">Early hint, not a pattern yet</p>
            )}
            <h1 className="font-joe text-3xl leading-tight font-semibold text-balance">
              {reading.headline}
            </h1>
            <p className="mt-3 text-lg">
              {reading.needs === "gut"
                ? `You've been steady with it. Now I need about ${reading.needed} more gut days before I can say anything useful.`
                : reading.body}
            </p>
            {reading.weekend && (
              <p className="mt-3 text-lg font-bold">
                {reading.weekend.misses} of your {reading.weekend.of} misses were on a weekend. So
                it's the weekend plan that needs fixing, not you.
              </p>
            )}
            <div className="mt-5 flex justify-between gap-0.5">
              {sheets.map((d) => (
                <Mark key={d.day} day={d} toCome={!pretend && d.day > today} />
              ))}
            </div>
            <p className="mt-3 text-base">
              {daily && `Took it ${c.taken}. Missed ${c.missed}. Not sure ${c.unsure}. `}
              Rough gut {c.rough} of {c.gutKnown}.
              {c.recalled > 0 && ` ${c.recalled} filled in from memory.`}
            </p>
          </section>

          {reading.ask && !pretend && (
            <section className="joe-sheet !p-0">
              <AskSomeone who="your GI team" text={reading.ask} />
            </section>
          )}
          {reading.ask && pretend && (
            <section className="joe-sheet">
              <p className="font-bold">You'd have this ready for your GI team:</p>
              <p className="mt-1 text-lg">{reading.ask}</p>
            </section>
          )}

          {daily && toCome > 0 && (
            <section className="joe-sheet joe-on-paper">
              <h2 className="font-joe text-2xl font-semibold">
                {pretend ? "Try another two weeks" : "Want to peek ahead?"}
              </h2>
              <p className="mt-1 mb-4 text-base">
                {pretend
                  ? "Or change any day below and watch my answer move."
                  : "See what I'd say after two weeks. It's pretend, so it won't touch your record."}
              </p>
              <div className="flex flex-wrap gap-2">
                {STORIES.map((story) => (
                  <button
                    key={story.value}
                    type="button"
                    className="joe-choice text-left"
                    onClick={() => {
                      setPretend(pretendAhead(real, today, story.value));
                      setOpen(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {story.label}
                  </button>
                ))}
              </div>
            </section>
          )}

          <h2 className="joe-sheet !border-b-0 !pb-2 font-joe text-2xl font-semibold">
            {toCome > 0 ? "Your two weeks" : "Your last two weeks"}
          </h2>
          <p className="bg-paper px-6 pb-4 text-base">
            {toCome > 0
              ? `It starts with the days you told me about. ${toCome} still to come.`
              : "A bad one never starts the roll over."}
          </p>
          {failed && (
            <p className="bg-paper px-6 pb-4 font-bold">
              That didn't save. Check your connection and tap it again.
            </p>
          )}
          <ol>
            {sheets.map((d) =>
              !pretend && d.day > today ? (
                <li
                  key={d.day}
                  className="flex items-center gap-3 border-b-3 border-dashed border-[#d3bd98] bg-paper px-5 py-1.5 text-base text-[#75655a]"
                >
                  <Mark day={d} size={20} toCome />
                  {weekday(d.day)} {Number(d.day.slice(8))}
                </li>
              ) : (
                <li
                  key={d.day}
                  className={`border-b-3 border-dashed border-[#d3bd98] ${open === d.day ? "bg-[#f6e6c8]" : "bg-paper"}`}
                >
                  <button
                    type="button"
                    className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left hover:bg-[#f8ecd6]"
                    aria-expanded={open === d.day}
                    onClick={() => setOpen(open === d.day ? null : d.day)}
                  >
                    <Mark day={d} size={20} />
                    <span className="grow">
                      <span className="block font-bold">
                        {d.day === today ? "Today" : weekday(d.day)}{" "}
                        <span className="font-normal text-[#75655a]">{Number(d.day.slice(8))}</span>
                      </span>
                      <span className="block text-base text-[#5d4c50]">
                        {[
                          d.medication && MED_WORDS[d.medication],
                          d.gut && `${d.gut} gut`,
                          ...d.flags.map((f) => clinical.redFlags.flags[f].label.toLowerCase()),
                          d.meals.length > 0 && d.meals.join(", "),
                        ]
                          .filter(Boolean)
                          .join(", ") || "Nothing yet"}
                      </span>
                    </span>
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-full ${open === d.day ? "bg-ink text-paper" : "text-ink"}`}
                    >
                      <Icon name="pencil" size={19} />
                      <span className="sr-only">Edit</span>
                    </span>
                  </button>
                  {open === d.day && (
                    <div className="joe-unroll">
                      <div className="joe-on-paper grid min-h-0 gap-3 overflow-hidden px-6 pb-5">
                        {daily && (
                          <Row
                            label="Medication"
                            options={MEDICATION_CHOICES}
                            value={d.medication}
                            onChoose={(medication) => edit({ day: d.day, medication })}
                          />
                        )}
                        {d.medication === "missed" && (
                          <Row
                            label="What was going on"
                            options={REASONS.map((r) => ({
                              value: r,
                              label: clinical.missedDays.reasons[r].label,
                            }))}
                            value={d.reason}
                            onChoose={(reason) => edit({ day: d.day, reason })}
                          />
                        )}
                        <Row
                          label="Gut"
                          options={GUT_CHOICES}
                          value={d.gut}
                          onChoose={(gut) => edit({ day: d.day, gut })}
                        />
                      </div>
                    </div>
                  )}
                </li>
              ),
            )}
          </ol>

          {!pretend && (
            <section className="joe-sheet">
              <h2 className="font-joe text-2xl font-semibold">For your next appointment</h2>
              <Copy
                text={summary(
                  real.filter((d) => d.day <= today),
                  reading,
                  person.kind,
                  today,
                  clinical,
                )}
              />
            </section>
          )}
        </div>

        <div className="mx-[9.5%] mt-6 grid gap-4 text-base text-[var(--quiet)]">
          <p>{clinical.reading.always}</p>
          <p>{clinical.wording.not_reviewed}</p>
          {leaving === "no" ? (
            <button
              type="button"
              className="cursor-pointer justify-self-start underline underline-offset-4"
              onClick={() => setLeaving("sure")}
            >
              Delete everything I've told Joe
            </button>
          ) : (
            <div className="bg-paper p-4 text-ink">
              <p>
                This deletes your answers, days and plans for good. What stays is your sign-in, and
                a log of when Joe used AI, with none of your words in it.
              </p>
              <div className="mt-3 flex flex-wrap gap-4">
                <button
                  type="button"
                  className="joe-ink"
                  onClick={forget}
                  disabled={leaving === "busy"}
                >
                  {leaving === "busy" ? "Deleting…" : "Delete it all"}
                </button>
                <button type="button" className="joe-link" onClick={() => setLeaving("no")}>
                  Keep it
                </button>
              </div>
              {leaving === "failed" && <p className="mt-2">That didn't work. Try again.</p>}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function Row<T extends string>({
  label,
  options,
  value,
  onChoose,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChoose: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="joe-choice"
            aria-pressed={value === o.value}
            onClick={() => onChoose(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Copy({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <>
      <p className="mt-3 text-base whitespace-pre-line select-all">{text}</p>
      <button
        type="button"
        className="joe-ink mt-4"
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setState("copied"),
            () => setState("failed"),
          )
        }
      >
        {state === "copied" ? "Copied" : "Copy the summary"}
      </button>
      {state === "failed" && <p className="mt-2">Copying didn't work. Select the text instead.</p>}
    </>
  );
}
