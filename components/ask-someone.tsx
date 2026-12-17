"use client";
import { useState } from "react";

/** A question to copy for a pharmacist or GI team. Joe never answers these himself. */
export function AskSomeone({ who, text, note }: { who: string; text: string; note?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <div className="bg-paper p-5 text-ink">
      <p className="text-base text-[#5d4c50]">For {who}</p>
      <p className="mt-1 text-lg select-all">{text}</p>
      {note && <p className="mt-3 text-base font-bold">{note}</p>}
      <button type="button" className="joe-ink mt-4" onClick={copy}>
        {state === "copied" ? "Copied" : "Copy the question"}
      </button>
      <p className="mt-2 text-base" aria-live="polite">
        {state === "failed" && "Copying didn't work. Press and hold the question to select it."}
      </p>
    </div>
  );
}
