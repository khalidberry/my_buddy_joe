"use client";
import { useRef, useState } from "react";
import { listen } from "@/ai/actions";
import type { Heard } from "@/ai/jobs";
import { clinical } from "@/engine/clinical";
import { flagsMentioned, mentionsStopping } from "@/engine/red-flags";
import type { Flag } from "@/engine/types";
import { AskSomeone } from "./ask-someone";
import { Icon } from "./icons";
import { useVoice } from "./use-voice";

const HEARD = {
  taken: "You took it",
  missed: "You missed it",
  unsure: "You're not sure if you took it",
  good: "Your gut was good",
  okay: "Your gut was okay",
  rough: "Your gut was rough",
} as const;

const MAX_WORDS = 500;

type Stage =
  | { at: "writing"; trouble?: string }
  | { at: "reading" }
  | { at: "flags"; left: Flag[]; yes: Flag[] }
  | { at: "stopping" }
  | { at: "check"; heard: Heard };

/**
 * Someone tells Joe about a day in their own words. Rules look for anything
 * worrying first, here in the browser, so that works even if the AI doesn't.
 * Then Joe says back what he heard. Nothing is saved until they agree.
 */
export function OwnWords({
  title,
  daily,
  onFlags,
  onHeard,
  onClose,
}: {
  title: string;
  daily: boolean;
  onFlags: (flags: Flag[]) => void;
  onHeard: (heard: Heard, askedAboutFlags: boolean) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(false);
  const [stage, setStage] = useState<Stage>({ at: "writing" });
  const before = useRef("");
  const voice = useVoice((words) =>
    setText(`${before.current} ${words}`.trim().slice(0, MAX_WORDS)),
  );
  const sorting = useRef<Promise<Heard | null>>(Promise.resolve(null));

  const send = () => {
    voice.stop();
    sorting.current = listen(text).catch(() => null);
    const flags = flagsMentioned(text, clinical);
    setAsked(flags.length > 0);
    if (flags.length > 0) setStage({ at: "flags", left: flags, yes: [] });
    else afterFlags();
  };
  const afterFlags = () => {
    if (mentionsStopping(text, clinical)) setStage({ at: "stopping" });
    else sayBack();
  };
  const sayBack = async () => {
    setStage({ at: "reading" });
    const sorted = await sorting.current;
    const heard = sorted && {
      gut: sorted.gut,
      medication: daily ? sorted.medication : null,
      reason: daily ? sorted.reason : null,
    };
    if (heard?.medication || heard?.gut) setStage({ at: "check", heard });
    else setStage({ at: "writing", trouble: "I didn't quite catch that. Tapping works too." });
  };

  if (stage.at === "flags") {
    const [flag, ...left] = stage.left;
    const answer = (yes: boolean) => {
      const found = yes ? [...stage.yes, flag] : stage.yes;
      if (left.length > 0) return setStage({ ...stage, left, yes: found });
      // Anything worrying goes straight to the care-team card.
      if (found.length > 0) return onFlags(found);
      afterFlags();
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
        <button type="button" className="joe-press justify-self-start" onClick={onClose}>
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
        {title}
      </label>
      <textarea
        id="words"
        className="joe-write min-h-28"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="was at my sister's, no privacy, gut was awful"
        maxLength={MAX_WORDS}
        readOnly={voice.state === "on"}
        disabled={reading}
      />
      {voice.supported && (
        <button
          type="button"
          className="joe-choice flex items-center gap-2.5 justify-self-start"
          aria-pressed={voice.state === "on"}
          disabled={reading}
          onClick={() => {
            if (voice.state === "on") return voice.stop();
            before.current = text;
            voice.start();
          }}
        >
          <Icon name="mic" />
          {voice.state === "on" ? "I'm listening. Tap to stop" : "Talk instead"}
        </button>
      )}
      <p aria-live="polite" className="empty:hidden">
        {voice.state === "blocked" &&
          "Your browser is blocking the microphone. Allow it for this site, or type instead."}
        {voice.state === "failed" && "I couldn't hear that. Try again, or type instead."}
      </p>
      <p className="max-w-prose text-base text-[var(--quiet)]">
        An AI (Claude) reads this so I can fill in your day. I don't keep the message, and nothing's
        saved until you say I got it right.
        {voice.supported &&
          " If you talk, your browser turns it into text, and some send the sound to their maker to do that. I never get the recording."}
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
