"use client";

/** A row of tappable answers. Used for every question Joe asks. */
export function Choices<T extends string>({
  options,
  value,
  onChoose,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value?: T | null;
  onChoose: (value: T) => void;
  label: string;
}) {
  return (
    <fieldset className="flex flex-wrap gap-2.5">
      <legend className="sr-only">{label}</legend>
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
    </fieldset>
  );
}

/** Ready-made answers for a writing box. Tapping one fills it in, and it can still be changed. */
export function Ideas({
  ideas,
  value,
  onPick,
}: {
  ideas: readonly string[];
  value: string;
  onPick: (idea: string) => void;
}) {
  return (
    <fieldset className="flex flex-wrap gap-2.5">
      <legend className="mb-2 text-[var(--quiet)]">Borrow one of mine, or write your own.</legend>
      {ideas.map((idea) => (
        <button
          key={idea}
          type="button"
          className="joe-choice text-left"
          aria-pressed={value === idea}
          onClick={() => onPick(value === idea ? "" : idea)}
        >
          {idea}
        </button>
      ))}
    </fieldset>
  );
}

export const MEDICATION_CHOICES = [
  { value: "taken", label: "Took it" },
  { value: "missed", label: "Missed it" },
  { value: "unsure", label: "Not sure" },
] as const;

export const GUT_CHOICES = [
  { value: "good", label: "Good" },
  { value: "okay", label: "Okay" },
  { value: "rough", label: "Rough" },
] as const;
