import Link from "next/link";
import { redirect } from "next/navigation";
import { WallRoll } from "@/components/joe/wall-roll";
import { clinical } from "@/engine/clinical";
import { cueText } from "@/engine/repair";
import { isDaily } from "@/engine/types";
import { getRecord } from "@/lib/record";
import { plainReflection } from "@/lib/understand";

export default async function PromisePage() {
  const record = await getRecord();
  if (!record) redirect("/meet");
  const { person, days, plans } = record;
  const daily = isDaily(person.kind);
  const it = person.nickname ?? "your medication";
  const active = plans.find((p) => p.status === "active");
  const plan = active && cueText(active.cueId, person.habit, clinical);

  return (
    <main className="joe-tiles min-h-dvh overflow-hidden pb-16">
      <div className="mx-auto w-full max-w-lg px-4 pt-8">
        <WallRoll smile={0.75} />
        <div className="mx-[9.5%] -mt-3 text-ink">
          <section className="joe-sheet">
            <h1 className="font-joe text-3xl leading-tight font-semibold text-balance">
              Here's what I get about you, {person.name}.
            </h1>
            <p className="mt-3 text-xl leading-relaxed">
              {person.reflection ?? plainReflection(person, days)}
            </p>
          </section>
          {daily ? (
            <section className="joe-sheet">
              <h2 className="font-joe text-2xl font-semibold">Here's my idea: two weeks.</h2>
              <p className="mt-2">
                Give me twenty seconds a day for two weeks, and I'll count the{" "}
                {days.length || "few"} days you just told me about. We find out together if {it} has
                had a fair go.
              </p>
              <p className="mt-3">{clinical.wording.two_weeks}</p>
              <p className="mt-3">
                You can stop whenever you like. If two weeks sounds long, just do tomorrow.
              </p>
              {plan && <p className="mt-3 font-bold">First up: {plan}</p>}
            </section>
          ) : (
            <section className="joe-sheet">
              <h2 className="font-joe text-2xl font-semibold">Here's my idea.</h2>
              <p className="mt-2">
                Give me twenty seconds a day. I'll keep track of the days between doses, so your
                next appointment starts with facts instead of “so, how have you been?”
              </p>
            </section>
          )}
          {daily && (
            <section className="joe-sheet">
              <h2 className="font-joe text-2xl font-semibold">What you'd have by then</h2>
              <p className="mt-2">Something real to take to your GI team. For example:</p>
              <p className="mt-3 font-joe text-xl leading-snug">
                “13 of 14 days, and still rough. That isn't you slipping.”
              </p>
              <p className="my-2">or</p>
              <p className="font-joe text-xl leading-snug">
                “13 of 14 days, and most of them calm. The steady part was you.”
              </p>
              <p className="mt-4">Whichever it is, you won't be guessing any more.</p>
            </section>
          )}
          <section className="joe-sheet">
            <h2 className="font-joe text-2xl font-semibold">What I promise</h2>
            <p className="mt-2">
              “Missed it” and “not sure” are always good answers. No streaks to lose. No lectures.
              Your record is yours, and you decide who sees it. If I don't know something, I'll say
              so.
            </p>
          </section>
          <section className="joe-sheet">
            <Link href="/today" className="joe-ink inline-block text-xl">
              Finally. Let's go
            </Link>
          </section>
        </div>
        <p className="mx-[9.5%] mt-6 text-base text-[var(--quiet)]">
          {clinical.wording.not_reviewed}
        </p>
      </div>
    </main>
  );
}
