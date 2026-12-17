"use client";
import { useState } from "react";
import { type Listened, listen } from "@/ai/actions";
import type { Heard } from "@/ai/jobs";
import { clinical } from "@/engine/clinical";
import type { Flag } from "@/engine/types";
import { AskSomeone } from "./ask-someone";

const HEARD = {
  taken: "You took it",
  missed: "You missed it",
  unsure: "You're not sure if you took it",
  good: "Your gut was good",
  okay: "Your gut was okay",
  rough: "Your gut was rough",
} as const;

type Stage =
  | { at: "writing"; trouble?: string }
  | { at: "reading" }
  | { at: "flags"; left: Flag[]; yes: Flag[]; rest: Listened }
  | { at: "stopping"; rest: Listened }
  | { at: "check"; heard: Heard };

/**
 * Someone tells Joe about a day in their own words. He checks anything worrying
 * first, then says back what he heard. Nothing is saved until they agree.
 */
export function OwnWords({
  daily,
  onFlags,
  onHeard,
  onClose,
}: {
  daily: boolean;
  onFlags: (flags: Flag[]) => void;
  onHeard: (heard: Heard, askedAboutFlags: boolean) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(false);
  const [stage, setStage] = useState<Stage>({ at: "writing" });

  const afterFlags = (rest: Listened) => {
    if (rest.stopping) return setStage({ at: "stopping", rest });
    afterStopping(rest);
  };
  const afterStopping = ({ heard }: Listened) => {
    const usable = heard && {
      ...heard,
      medication: daily ? heard.medication : null,
      reason: daily ? heard.reason : null,
    };
    if (usable && (usable.medication || usable.gut)) setStage({ at: "check", heard: usable });
    else
      setStage({ at: "writing", trouble: "I didn't catch how the day went. Tapping works too." });
  };

  const send = async () => {
    setStage({ at: "reading" });
    try {
      const rest = await listen(text);
      if (rest.flags.length > 0) {
        setAsked(true);
        setStage({ at: "flags", left: rest.flags, yes: [], rest });
      } else afterFlags(rest);
    } catch {
      setStage({ at: "writing", trouble: "I couldn't read that just now. Tapping still works." });
    }
  };

  if (stage.at === "flags") {
    const [flag, ...left] = stage.left;
    const answer = (yes: boolean) => {
      const found = yes ? [...stage.yes, flag] : stage.yes;
      if (left.length > 0) return setStage({ ...stage, left, yes: found });
      // Anything worrying goes straight to the care-team card.
      if (found.length > 0) return onFlags(found);
      afterFlags(stage.rest);
    };
    return (
      <div className="grid gap-5">
        <p className="joe-say">{clinical.redFlags.flags[flag].confirm}</p>
        <div className="flex gap-3">
          <button type="button" className="joe-choice" onClick={() => answer(true)}>
            Yes
          </button>
          <button type="button" className="joe-choice" onClick={() => answer(false)}>
            No
          </button>
        </div>
      </div>
    );
  }

  if (stage.at === "stopping") {
    const { who, text: question } = clinical.wording.questions.stopping;
    return (
      <div className="grid gap-5">
        <p className="joe-say">{clinical.wording.stopping.reply}</p>
        <AskSomeone who={who} text={question} />
        <button
          type="button"
          className="joe-press justify-self-start"
          onClick={() =>
            stage.rest.heard?.medication || stage.rest.heard?.gut
              ? afterStopping(stage.rest)
              : onClose()
          }
        >
          Okay
        </button>
      </div>
    );
  }

  if (stage.at === "check") {
    const { medication, gut, reason } = stage.heard;
    return (
      <div className="grid gap-5">
        <p className="joe-say">Here's what I heard. Is that right?</p>
        <ul className="grid gap-1 bg-paper p-5 font-joe text-xl text-ink">
          {medication && <li>{HEARD[medication]}</li>}
          {reason && <li>{clinical.missedDays.reasons[reason].label}</li>}
          {gut && <li>{HEARD[gut]}</li>}
        </ul>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="joe-press" onClick={() => onHeard(stage.heard, asked)}>
            That's right
          </button>
          <button type="button" className="joe-choice" onClick={onClose}>
            No, I'll tap it
          </button>
        </div>
      </div>
    );
  }

  const reading = stage.at === "reading";
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) send();
      }}
    >
      <label className="joe-say" htmlFor="words">
        Go on then. How did it go?
      </label>
      <textarea
        id="words"
        className="joe-write min-h-28"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="was at my sister's, no privacy, gut was awful"
        maxLength={500}
        disabled={reading}
      />
      <p className="max-w-prose text-base text-[var(--quiet)]">
        An AI (Claude) reads this so I can fill in your day. I don't keep the message, and nothing's
        saved until you say I got it right.
      </p>
      <p aria-live="polite">{stage.at === "writing" && stage.trouble}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="joe-press" disabled={reading}>
          {reading ? "Listening…" : "Tell Joe"}
        </button>
        <button type="button" className="joe-link" onClick={onClose}>
          I'd rather tap
        </button>
      </div>
    </form>
  );
}
