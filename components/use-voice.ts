"use client";
import { useEffect, useRef, useState } from "react";

/** The parts of the browser's speech recognition Joe uses. TypeScript doesn't ship these. */
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type Maker = new () => Recognition;

function findMaker(): Maker | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/**
 * Talking instead of typing, using what the browser already has. The words land
 * in the same box, so they go through the same checks and can be fixed first.
 */
export function useVoice(onWords: (words: string) => void) {
  const [state, setState] = useState<"off" | "on" | "blocked" | "failed">("off");
  const current = useRef<Recognition | null>(null);
  const ended = useRef<() => void>(() => {});
  useEffect(() => () => current.current?.abort(), []);

  const start = () => {
    const Maker = findMaker();
    if (!Maker) return;
    const r = new Maker();
    r.continuous = true;
    r.interimResults = true;
    r.lang = navigator.language;
    r.onresult = (e) =>
      onWords(
        Array.from(e.results, (result) => result[0].transcript.trim())
          .filter(Boolean)
          .join(" "),
      );
    r.onerror = (e) => {
      if (e.error === "aborted" || e.error === "no-speech") return;
      setState(e.error === "not-allowed" ? "blocked" : "failed");
    };
    r.onend = () => {
      setState((s) => (s === "on" ? "off" : s));
      ended.current();
    };
    current.current = r;
    setState("on");
    try {
      r.start();
    } catch {
      setState("failed");
    }
  };

  /** The last few words can arrive after someone stops, so this waits for them. */
  const stop = () =>
    new Promise<void>((done) => {
      if (state !== "on") return done();
      ended.current = done;
      setTimeout(done, 1500);
      current.current?.stop();
    });

  return { supported: findMaker() !== undefined, state, start, stop };
}
