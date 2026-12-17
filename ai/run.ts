import "server-only";
import { db } from "@/lib/supabase";
import { ask, type Job, MODEL } from "./ask";

const CALLS_PER_DAY = 20;

/** Runs a job for the signed-in person: daily limit, the call, then a log with no content in it. */
export async function run<T>(job: Job<T>): Promise<T | null> {
  const client = db();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const used = await client
    .from("ai_calls")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  // If the limit can't be checked, don't spend.
  if (used.error || (used.count ?? 0) >= CALLS_PER_DAY) return null;

  const outcome = await ask(job);
  const { error } = await client.from("ai_calls").insert({
    job: job.name,
    model: MODEL,
    result: outcome.result,
    latency_ms: outcome.latencyMs,
    input_tokens: outcome.inputTokens,
    output_tokens: outcome.outputTokens,
  });
  if (error) console.error("AI call not logged:", error.message);
  return outcome.answer;
}
