/**
 * Proves the privacy rules on the real services: two Clerk test users, real
 * session tokens, the real database. Run with `bun run test:access`.
 */
import { createClient } from "@supabase/supabase-js";

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};
const secret = env("CLERK_SECRET_KEY");
if (!secret.startsWith("sk_test_"))
  throw new Error("This only runs against a development instance.");

async function clerk(path: string, method = "POST", body?: object) {
  const response = await fetch(`https://api.clerk.com/v1${path}`, {
    method,
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Clerk ${method} ${path}: ${response.status}`);
  return response.json();
}

async function person(label: string) {
  const user = await clerk("/users", "POST", {
    email_address: [`joe-${label}-${Date.now()}+clerk_test@example.com`],
    password: `${crypto.randomUUID()}Aa1!`,
  });
  const session = await clerk("/sessions", "POST", { user_id: user.id });
  const { jwt } = await clerk(`/sessions/${session.id}/tokens`);
  const client = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { accessToken: async () => jwt },
  );
  return { id: user.id as string, client };
}

let failures = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (!ok) failures += 1;
  console.log(
    `${ok ? "pass" : "FAIL"}  ${name}${ok || !detail ? "" : `  ${JSON.stringify(detail)}`}`,
  );
};

const ana = await person("ana");
const ben = await person("ben");
try {
  const row = { name: "Ana", medication_kind: "suppository", habit: "brush your teeth" };
  const made = await ana.client.from("people").insert(row).select().single();
  check("Ana can save her own record", made.data?.user_id === ana.id, made.error);
  const day = await ana.client.from("days").insert({ day: "2026-12-17", medication: "missed" });
  check("Ana can log a day", !day.error, day.error);

  for (const table of ["people", "days", "plans", "ai_calls"]) {
    const seen = await ben.client.from(table).select("user_id");
    check(`Ben sees nothing in ${table}`, !seen.error && seen.data.length === 0, seen);
  }
  const edit = await ben.client.from("people").update({ name: "x" }).eq("user_id", ana.id).select();
  check("Ben can't change Ana's record", (edit.data ?? []).length === 0, edit);
  const wipe = await ben.client.from("days").delete().eq("user_id", ana.id).select();
  check("Ben can't delete Ana's days", (wipe.data ?? []).length === 0, wipe);
  const forge = await ben.client.from("people").insert({ ...row, user_id: ana.id });
  check("Ben can't write as Ana", forge.error !== null);
  const call = { job: "t", model: "t", result: "ok", latency_ms: 1 };
  await ana.client.from("ai_calls").insert(call);
  const reset = await ana.client.from("ai_calls").delete().eq("user_id", ana.id).select();
  check("Ana can't delete AI calls to dodge the daily limit", reset.error !== null, reset);
  const still = await ana.client.from("people").select("name").single();
  check("Ana's record is untouched", still.data?.name === "Ana", still);
} finally {
  await ana.client.from("people").delete().eq("user_id", ana.id);
  for (const p of [ana, ben]) await clerk(`/users/${p.id}`, "DELETE");
}
if (failures > 0) process.exit(1);
