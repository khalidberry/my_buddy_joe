import { clinical, fill } from "@/engine/clinical";
import type { CareAlert } from "@/engine/red-flags";

/** Shown by rule, never by AI. No jokes here. */
export function CareCard({
  alert,
  onSeen,
  onMistake,
}: {
  alert: CareAlert;
  onSeen: () => void;
  onMistake?: () => void;
}) {
  const { card, flags } = clinical.redFlags;
  return (
    <section className="bg-paper p-6 text-ink" role="alert">
      <h1 className="font-joe text-3xl leading-tight font-semibold">{card.title}</h1>
      {alert.flags.length > 0 && (
        <p className="mt-3 text-lg font-bold">
          You told me: {alert.flags.map((f) => flags[f].label.toLowerCase()).join(", ")}
        </p>
      )}
      <p className="mt-3 text-lg">
        {alert.flags.length > 0 ? card.body : fill(card.rough_run, { count: alert.roughRun })}
      </p>
      <p className="mt-3 text-lg font-bold">{card.emergency}</p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="button" className="joe-ink" onClick={onSeen}>
          Okay, I've read it
        </button>
        {onMistake && (
          <button type="button" className="joe-link" onClick={onMistake}>
            I tapped that by mistake
          </button>
        )}
      </div>
      <p className="mt-4 text-base text-[#5d4c50]">{clinical.wording.not_reviewed}</p>
    </section>
  );
}
