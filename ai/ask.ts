import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

export const MODEL = "claude-haiku-5-5";
const TIMEOUT_MS = 6_000;

export type Job<T> = {
  name: "words" | "meal" | "reflection";
  system: string;
  content: Anthropic.MessageParam["content"];
  schema: z.ZodType<T>;
  /** Returns why the answer can't be used, or null if it's fine. */
  check?: (answer: T) => string | null;
};
export type Outcome<T> = {
  /** The checked answer, or null. Null always means "use the plain version". */
  answer: T | null;
  result: "ok" | "refused" | "unreadable" | "blocked" | "timeout" | "error" | "over_limit";
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
};

/**
 * One call to Claude: a fixed answer format, then checks in code. It never
 * throws, because every screen has to work without it.
 */
export async function ask<T>(job: Job<T>): Promise<Outcome<T>> {
  const started = performance.now();
  const done = (
    result: Outcome<T>["result"],
    answer: T | null,
    usage?: Anthropic.Usage,
  ): Outcome<T> => ({
    answer,
    result,
    latencyMs: Math.round(performance.now() - started),
    inputTokens: usage?.input_tokens ?? 0,
    outputTokens: usage?.output_tokens ?? 0,
  });

  try {
    const message = await new Anthropic().messages.parse(
      {
        model: MODEL,
        max_tokens: 1024,
        // Short sorting jobs with someone waiting, so speed beats deliberation.
        thinking: { type: "disabled" },
        system: job.system,
        messages: [{ role: "user", content: job.content }],
        output_config: { effort: "low", format: zodOutputFormat(job.schema) },
      },
      { timeout: TIMEOUT_MS, maxRetries: 0 },
    );
    if (message.stop_reason === "refusal") return done("refused", null, message.usage);
    const answer = message.parsed_output;
    if (answer === null) return done("unreadable", null, message.usage);
    if (job.check?.(answer)) return done("blocked", null, message.usage);
    return done("ok", answer, message.usage);
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) return done("timeout", null);
    if (error instanceof Anthropic.APIError) return done("error", null);
    return done("unreadable", null);
  }
}
