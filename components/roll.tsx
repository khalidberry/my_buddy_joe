"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { clinical } from "@/engine/clinical";
import { read } from "@/engine/reading";
import { summary } from "@/engine/summary";
import { blankDay, type Day, isDaily, REASONS } from "@/engine/types";
import { forgetMe } from "@/lib/actions";
import { type LocalDate, lastDays, weekday } from "@/lib/dates";
import type { Record } from "@/lib/record";
import { AskSomeone } from "./ask-someone";
import { GUT_CHOICES, MEDICATION_CHOICES } from "./choice";
import { WallRoll } from "./joe/wall-roll";
import { TopBar } from "./top-bar";
import { useRecord, useToday } from "./use-record";

const MED_WORDS = { taken: "Took it", missed: "Missed it", unsure: "Not sure" } as const;

/** Shape carries the meaning, so it reads without colour. */
function Mark({ day, size = 18 }: { day: Day; size?: number }) {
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
  const reading = read(days, today, person.kind, clinical);
  const sheets = lastDays(today, clinical.reading.window_days).map(
    (day) => days.find((d) => d.day === day) ?? blankDay(day),
  );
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
                <Mark key={d.day} day={d} />
              ))}
            </div>
            <p className="mt-3 text-base">
              {daily && `Took it ${c.taken}. Missed ${c.missed}. Not sure ${c.unsure}. `}
              Rough gut {c.rough} of {c.gutKnown}.
              {c.recalled > 0 && ` ${c.recalled} filled in from memory.`}
            </p>
          </section>

          {reading.ask && (
            <section className="joe-sheet !p-0">
              <AskSomeone who="your GI team" text={reading.ask} />
            </section>
          )}

          <h2 className="joe-sheet !border-b-0 !pb-2 font-joe text-2xl font-semibold">
            Your last two weeks
          </h2>
          <p className="bg-paper px-6 pb-4 text-base">
            Tap a sheet to fill it in or change it. A bad one never starts the roll over.
          </p>
          {failed && (
            <p className="bg-paper px-6 pb-4 font-bold">
              That didn't save. Check your connection and tap it again.
            </p>
          )}
          <ol>
            {[...sheets].reverse().map((d) => (
              <li key={d.day} className="border-b-3 border-dashed border-[#d3bd98] bg-paper">
                <button
                  type="button"
                  className="flex min-h-14 w-full cursor-pointer items-center gap-4 px-6 py-2.5 text-left hover:bg-[#f8ecd6]"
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
                        .join(", ") || "Blank"}
                    </span>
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
                          onChoose={(medication) => logDay({ day: d.day, medication })}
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
                          onChoose={(reason) => logDay({ day: d.day, reason })}
                        />
                      )}
                      <Row
                        label="Gut"
                        options={GUT_CHOICES}
                        value={d.gut}
                        onChoose={(gut) => logDay({ day: d.day, gut })}
                      />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ol>

          <section className="joe-sheet">
            <h2 className="font-joe text-2xl font-semibold">For your next appointment</h2>
            <Copy text={summary(sheets, reading, person.kind, today, clinical)} />
          </section>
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
