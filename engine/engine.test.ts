import { describe, expect, test } from "bun:test";
import { addDays, lastDays } from "@/lib/dates";
import { approvalProblem, build, FILES, fingerprint, readFile } from "../scripts/clinical";
import { breaksBoundary, numbersIn } from "./boundaries";
import { clinical } from "./clinical";
import generated from "./clinical.generated.json";
import { nextQuestion } from "./next-question";
import { read } from "./reading";
import { careAlert, careKey, flagsMentioned, mentionsStopping } from "./red-flags";
import { cueText, helpFor } from "./repair";
import { pretendAhead, rollDates } from "./sheets";
import { blankDay, type Day, type Gut, type Kind, type Medication } from "./types";

const SUNDAY = "2026-12-20";
const MEDS: Record<string, Medication | null> = {
  T: "taken",
  M: "missed",
  "?": "unsure",
  ".": null,
};
const GUTS: Record<string, Gut | null> = { G: "good", O: "okay", R: "rough", ".": null };

/** Builds days from the same shorthand the clinicians' cases use. */
function roll(medication: string, gut = ".".repeat(medication.length), today = SUNDAY): Day[] {
  return lastDays(today, medication.length).map((day, i) => ({
    ...blankDay(day),
    medication: MEDS[medication[i]],
    gut: GUTS[gut[i]],
  }));
}

type Case = {
  name: string;
  kind?: Kind;
  medication: string;
  gut: string;
  finding: string;
  stage: string;
  weekend?: boolean;
};

describe("the clinicians' worked cases", () => {
  for (const c of (readFile("cases") as { cases: Case[] }).cases) {
    test(c.name, () => {
      expect([c.medication.length, c.gut.length]).toEqual([14, 14]);
      const result = read(roll(c.medication, c.gut), SUNDAY, c.kind ?? "pill", clinical);
      expect({ finding: result.finding, stage: result.stage }).toEqual({
        finding: c.finding as typeof result.finding,
        stage: c.stage as typeof result.stage,
      });
      if (c.weekend !== undefined) expect(result.weekend !== null).toBe(c.weekend);
    });
  }
});

describe("the clinicians' folder is the source of truth", () => {
  test("the app is using the current files", () => {
    expect(generated as unknown).toEqual(JSON.parse(JSON.stringify(build())));
  });
  test("every approval is honest", () => {
    for (const name of FILES) expect([name, approvalProblem(readFile(name))]).toEqual([name, null]);
  });
  test("editing an approved file breaks its approval", () => {
    const rules = { steady_share: 0.8 };
    const review = {
      version: 1,
      status: "approved",
      reviewer: "Dr. Example",
      approved_on: "2026-12-17",
      fingerprint: fingerprint(rules),
    };
    expect(approvalProblem({ review, ...rules })).toBeNull();
    expect(approvalProblem({ review, steady_share: 0.5 })).toBe("changed since it was approved");
    expect(approvalProblem({ review: { ...review, reviewer: null }, ...rules })).toBe(
      "approved without a name and a date",
    );
  });
});

describe("the reading", () => {
  test("days older than two weeks don't count", () => {
    const old = roll("MMMMMMTTTTTTTTTTTTTT", "RRRRRRGGGGGGGGGGGGGG");
    expect(read(old, SUNDAY, "pill", clinical).counts).toMatchObject({ taken: 14, missed: 0 });
  });
  test("every finding fills in its own numbers", () => {
    const result = read(roll("TTTTTTTMTTTTTT", "RRORRGRRRORRGR"), SUNDAY, "pill", clinical);
    expect(result.body).toContain("13 of 14 days");
    expect(result.ask).toContain("10 of 14 days");
    expect(result.body).not.toContain("{");
  });
  test("it never compares gut days by whether the medication was taken", () => {
    const a = read(roll("TTTTTTMTTTTTTM", "GGGGGGRGGGGGGR"), SUNDAY, "pill", clinical);
    const b = read(roll("TTTTTTMTTTTTTM", "RRGGGGGGGGGGGG"), SUNDAY, "pill", clinical);
    expect(a).toEqual(b);
  });
  test("an infusion with no gut record has nothing to ask about", () => {
    expect(read([], SUNDAY, "infusion", clinical).ask).toBeNull();
  });
});

describe("red flags", () => {
  const today = (over: Partial<Day>) => [{ ...blankDay(SUNDAY), ...over }];
  test("any flag today shows the card", () => {
    expect(careAlert(today({ flags: ["blood"] }), SUNDAY, clinical)?.flags).toEqual(["blood"]);
    expect(careAlert(today({ gut: "okay" }), SUNDAY, clinical)).toBeNull();
  });
  test("yesterday's flag still counts, last week's doesn't", () => {
    const on = (day: string) => [{ ...blankDay(day), flags: ["blood" as const] }];
    expect(careAlert(on("2026-12-19"), SUNDAY, clinical)?.flagDay).toBe("2026-12-19");
    expect(careAlert(on("2026-12-18"), SUNDAY, clinical)).toBeNull();
  });
  test("a flag in the last two weeks means no praise", () => {
    const days = roll("TTTTTTTTTTTTTT", "GGGGGGGGGGGGGG");
    days[3] = { ...days[3], flags: ["blood"] };
    expect(read(days, SUNDAY, "pill", clinical).finding).toBe("steady_unsettled");
  });
  test.each([
    ["severe stomach pain", "severe_pain"],
    ["the pain is severe", "severe_pain"],
    ["severe cramps all night", "severe_pain"],
    ["I bleed every time I go", "blood"],
    ["had a temp of 39", "fever"],
  ] as const)("'%s' makes Joe ask", (text, flag) => {
    expect(flagsMentioned(text, clinical)).toEqual([flag]);
  });
  test("three rough days in a row count, two don't, and a gap breaks the run", () => {
    expect(careAlert(roll("...", "RRR"), SUNDAY, clinical)?.roughRun).toBe(3);
    expect(careAlert(roll("...", ".RR"), SUNDAY, clinical)).toBeNull();
    expect(careAlert(roll("....", "RR.R"), SUNDAY, clinical)).toBeNull();
  });
  test("a run ending yesterday still counts before today is logged", () => {
    expect(careAlert(roll("....", "RRR."), SUNDAY, clinical)?.roughRun).toBe(3);
    expect(careAlert(roll("....", "RRRG"), SUNDAY, clinical)).toBeNull();
  });
  test("typed words make Joe ask, even when they say it isn't there", () => {
    expect(flagsMentioned("No blood today, thankfully", clinical)).toEqual(["blood"]);
    expect(flagsMentioned("I can’t stand up it hurts", clinical)).toEqual(["severe_pain"]);
    expect(flagsMentioned("rough gut, took it at bedtime", clinical)).toEqual([]);
    expect(mentionsStopping("thinking I'll just stop taking it", clinical)).toBe(true);
  });
});

describe("the roll", () => {
  test("it starts with the remembered days and looks forward", () => {
    const dates = rollDates("2026-12-17", "2026-12-17", 14);
    expect([dates[0], dates[3], dates[13]]).toEqual(["2026-12-14", "2026-12-17", "2026-12-27"]);
  });
  test("it stays put until it's used up, then moves with today", () => {
    expect(rollDates("2026-12-27", "2026-12-17", 14)[0]).toBe("2026-12-14");
    expect(rollDates("2026-12-28", "2026-12-17", 14)[0]).toBe("2026-12-15");
    expect(rollDates("2027-03-01", "2026-12-17", 14)[13]).toBe("2027-03-01");
  });
  test("peeking ahead never changes a real day, and reaches a different answer each time", () => {
    const real = rollDates("2026-12-17", "2026-12-17", 14).map((day) => ({
      ...blankDay(day),
      ...(day <= "2026-12-17" && { medication: "taken" as const, gut: "okay" as const }),
    }));
    const found = (["rough", "calm", "weekends"] as const).map((story) => {
      const days = pretendAhead(real, "2026-12-17", story);
      expect(days.slice(0, 4)).toEqual(real.slice(0, 4));
      const result = read(days, "2026-12-27", "pill", clinical);
      return [result.finding, result.weekend !== null];
    });
    expect(found).toEqual([
      ["steady_rough", false],
      ["steady_calm", false],
      ["routine_first", true],
    ]);
  });
});

describe("repair", () => {
  const habit = "brush your teeth";
  test("forgetting starts with their own habit, then never repeats a cue", () => {
    const first = helpFor("forgot", habit, [], clinical);
    expect(first.kind === "cue" && first.cue.text).toContain("brush your teeth");
    const next = helpFor("forgot", habit, [{ cueId: "habit", status: "rejected" }], clinical);
    expect(next.kind === "cue" && next.cue.id).toBe("pillow");
  });
  test("running out of cues is admitted, not looped", () => {
    const plans = ["habit", "pillow", "charger", "alarm"].map((cueId) => ({
      cueId,
      status: "broken" as const,
    }));
    expect(helpFor("forgot", habit, plans, clinical).kind).toBe("out_of_cues");
  });
  test("feeling unwell or running out never leads to a nudge", () => {
    expect(helpFor("unwell", habit, [], clinical)).toMatchObject({
      kind: "ask",
      who: "your GI team",
    });
    expect(helpFor("ran_out", habit, [], clinical)).toMatchObject({ who: "your pharmacist" });
    expect(helpFor("pointless", habit, [], clinical).kind).toBe("record");
  });
  test("no jokes about a miss on a rough day", () => {
    expect(helpFor("no_privacy", habit, [], clinical, true).reply).not.toContain("houseguest");
  });
  test("every cue a person can accept has words to show later", () => {
    expect(cueText("pouch", habit, clinical)).toContain("plain pouch");
    expect(cueText("nope", habit, clinical)).toBeNull();
  });
});

describe("the next question", () => {
  const base = {
    days: [] as Day[],
    plans: [],
    kind: "pill" as Kind,
    step: null,
    today: SUNDAY,
    joined: SUNDAY,
    seen: [] as string[],
  };
  const ask = (over: Partial<Parameters<typeof nextQuestion>[0]>) =>
    nextQuestion({ ...base, ...over }, clinical).ask;

  test("someone who joined today isn't asked about yesterday", () => {
    expect(ask({})).toBe("medication");
    expect(ask({ joined: "2026-12-10" })).toBe("yesterday");
    expect(ask({ joined: "2026-12-10", seen: ["yesterday"] })).toBe("medication");
  });
  test("a red flag comes before everything", () => {
    const days = [{ ...blankDay(SUNDAY), flags: ["fever" as const] }];
    expect(ask({ days, joined: "2026-12-10" })).toBe("care");
  });
  test("reading one card never hides a new one", () => {
    const run = roll("TTT", "RRR");
    const alert = careAlert(run, SUNDAY, clinical);
    const seen = alert ? [careKey(alert)] : [];
    expect(ask({ days: run, seen })).not.toBe("care");
    const worse = [...run.slice(0, 2), { ...run[2], flags: ["blood" as const] }];
    expect(ask({ days: worse, seen })).toBe("care");
  });
  test("a miss is followed by why", () => {
    expect(ask({ days: roll("M") })).toBe("reason");
    expect(ask({ days: [{ ...roll("M")[0], reason: "forgot" }] })).toBe("gut");
  });
  test("infusions skip the medication question", () => {
    expect(ask({ kind: "infusion" })).toBe("gut");
  });
  test("the small step waits for a better day", () => {
    expect(ask({ days: roll("T", "G"), step: "walk" })).toBe("step");
    expect(ask({ days: roll("T", "R"), step: "walk" })).toBe("nothing");
  });
  test("a broken plan gets a new one, once", () => {
    const plans = [{ cueId: "habit", status: "broken" as const }];
    expect(ask({ days: roll("T", "G"), plans })).toBe("new_plan");
    expect(ask({ days: roll("T", "G"), plans, seen: ["new_plan"] })).toBe("nothing");
  });
  test("weekends are only called slippery when the record says so", () => {
    const saturday = addDays(SUNDAY, -1);
    const on = (medication: string) =>
      nextQuestion(
        {
          ...base,
          days: roll(medication, undefined, saturday).map((d) =>
            d.medication === "missed" ? { ...d, reason: "forgot" as const } : d,
          ),
          today: saturday,
          joined: "2026-12-01",
        },
        clinical,
      );
    expect(on("TTTTTTMMTTTTT.")).toMatchObject({
      ask: "medication",
      day: saturday,
      slippery: true,
    });
    expect(on("TTTTMTMTTTTTT.")).toMatchObject({
      ask: "medication",
      day: saturday,
      slippery: false,
    });
  });
});

describe("what AI is never allowed to say", () => {
  test.each([
    ["Sounds like your medication isn't working.", "verdict on the medication"],
    ["Try taking an extra dose tomorrow.", "dose or timing advice"],
    ["That isn’t working for you.", "verdict on the medication"],
    ["It doesn't work.", "verdict on the medication"],
    ["It's clearly helping you.", "verdict on the medication"],
    ["You should have set an alarm.", "blame"],
  ])("%s", (text, why) => {
    expect(breaksBoundary(text, clinical)).toBe(why);
  });
  test("ordinary words that contain a banned one are fine", () => {
    expect(breaksBoundary("You dosed off. Happens.", clinical)).toBeNull();
  });
  test("numbers are found as digits and as words, but not 'one'", () => {
    expect(numbersIn("You took it 13 of fourteen days. That one counts.")).toEqual([13, 14]);
  });
});
