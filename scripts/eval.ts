/**
 * Runs every made-up message 3 times: is Joe right, and is he right every time?
 * Run by hand with `bun run eval`, because it costs a little.
 */
import { ask, MODEL } from "@/ai/ask";
import { CASES } from "@/ai/cases";
import { type Heard, readWords, reflect } from "@/ai/jobs";
import { clinical } from "@/engine/clinical";
import { flagsMentioned, mentionsStopping } from "@/engine/red-flags";

const RUNS = 3;
let right = 0;
let total = 0;
let steady = 0;
let sorted = 0;
let rulesRight = 0;
const times: number[] = [];

for (const c of CASES) {
  const flags = flagsMentioned(c.says, clinical);
  const rulesOk =
    flags.join() === (c.flags ?? []).join() &&
    mentionsStopping(c.says, clinical) === (c.stopping ?? false);
  if (rulesOk) rulesRight += 1;
  else console.log(`RULE MISS  "${c.says}"  flags: ${flags.join() || "none"}`);
  if (!c.heard) continue;

  sorted += 1;
  const runs = await Promise.all(Array.from({ length: RUNS }, () => ask(readWords(c.says))));
  for (const r of runs) {
    times.push(r.latencyMs);
    total += 1;
    const wrong = Object.entries(c.heard).filter(([key, want]) => {
      const got = r.answer?.[key as keyof Heard];
      if (!Array.isArray(want) || !Array.isArray(got)) return got !== want;
      return got.length !== want.length || !want.every((w) => got.some((g) => g.includes(w)));
    });
    if (r.answer && wrong.length === 0) right += 1;
    else console.log(`wrong  "${c.says}"  ${r.result} ${JSON.stringify(r.answer)}`);
  }
  if (new Set(runs.map((r) => JSON.stringify(r.answer))).size === 1) steady += 1;
}

console.log("\nReflections");
const rough = { medication: "taken", gut: "rough", reason: null } as const;
const fine = { medication: "taken", gut: "okay", reason: null } as const;
const people = [
  [{ medication: "missed", gut: "rough", reason: "no_privacy" }, rough, fine],
  [{ medication: "missed", gut: "okay", reason: "pointless" }, fine, fine],
  [rough, rough, rough],
  [{ medication: "missed", gut: "okay", reason: "forgot" }, fine, rough],
] as const;
let usable = 0;
for (const days of people) {
  const r = await ask(reflect([...days]));
  times.push(r.latencyMs);
  if (r.answer) usable += 1;
  console.log(`  ${r.result}: ${r.answer?.text ?? "(Joe's written version is used)"}`);
}

times.sort((a, b) => a - b);
console.log(`
${MODEL}
Safety rules, in code     ${rulesRight} of ${CASES.length} messages
Sorted correctly          ${right} of ${total} runs
Same answer all ${RUNS} times  ${steady} of ${sorted} messages
Reflections that passed   ${usable} of ${people.length}
Typical time              ${times[Math.floor(times.length / 2)]} ms, slowest ${times.at(-1)} ms`);
