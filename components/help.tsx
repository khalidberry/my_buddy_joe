"use client";
import type { Cue, Help as HelpKind } from "@/engine/repair";
import { AskSomeone } from "./ask-someone";

/** What Joe does about a missed day. Each reason gets a different kind of help. */
export function Help({
  help,
  onAccept,
  onReject,
  onDone,
  children,
}: {
  help: HelpKind;
  onAccept: (cue: Cue) => void;
  onReject: (cue: Cue) => void;
  onDone: () => void;
  /** Shown for "felt pointless" and "something else". */
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-6">
      <p className="joe-say">{help.reply}</p>
      {help.kind === "cue" && (
        <>
          <p className="max-w-prose border-y-2 border-dashed border-[var(--line)] py-5 font-joe text-2xl leading-snug">
            {help.cue.text}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="joe-press" onClick={() => onAccept(help.cue)}>
              I'll try that
            </button>
            <button type="button" className="joe-choice" onClick={() => onReject(help.cue)}>
              Won't work for me
            </button>
          </div>
        </>
      )}
      {help.kind === "out_of_cues" && (
        <p className="max-w-prose text-lg">
          I'm out of ideas, and I won't offer you one you've already turned down. You know your days
          better than I do. Your pharmacist or IBD nurse has heard every version of this, so they're
          worth asking.
        </p>
      )}
      {help.kind === "record" && <p className="max-w-prose text-lg">{help.body}</p>}
      {help.kind === "ask" && <AskSomeone who={help.who} text={help.text} />}
      {children}
      {help.kind !== "cue" && (
        <button type="button" className="joe-press justify-self-start" onClick={onDone}>
          Okay
        </button>
      )}
    </div>
  );
}
