"use client";
import Link from "next/link";
import { useState } from "react";
import { MOMENTS, openingReply } from "@/lib/copy";
import { WallRoll } from "./joe/wall-roll";

export function OpeningRoll() {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const count = answers.filter(Boolean).length;
  const done = answers.length === MOMENTS.length;

  return (
    <main className="joe-tiles min-h-dvh overflow-hidden pb-16">
      <div className="mx-auto w-full max-w-md px-4 pt-8">
        <h1 className="mb-5 text-center font-joe text-3xl leading-tight font-semibold text-balance">
          Has this happened to you?
        </h1>
        <WallRoll smile={0.1 + count * 0.23} />
        <div className="mx-[9.5%] -mt-3 text-ink" aria-live="polite">
          {done && (
            <div className="joe-unroll" key={`reply-${count}`}>
              <div className="joe-sheet">
                <p className="font-joe text-3xl leading-tight font-semibold text-balance">
                  {openingReply(count)}
                </p>
                <p className="mt-2">I'm Joe. I'm the spare roll.</p>
                <Link href="/sign-up" className="joe-ink mt-4 inline-block">
                  Come in
                </Link>
              </div>
            </div>
          )}
          {/* Newest first: paper comes out at the roll and pushes the rest down. */}
          {MOMENTS.slice(0, answers.length + 1)
            .map((moment, i) => ({ moment, i }))
            .reverse()
            .map(({ moment, i }) =>
              i < answers.length ? (
                <div key={moment} className="joe-sheet joe-sheet-old">
                  <p>{moment}</p>
                  <button
                    type="button"
                    className="joe-stamp"
                    data-yes={answers[i]}
                    aria-label={`${answers[i] ? "That's me" : "Not me"}. Tap to change.`}
                    onClick={() => setAnswers((all) => all.map((v, n) => (n === i ? !v : v)))}
                  >
                    {answers[i] ? "That's me" : "Not me"}
                  </button>
                </div>
              ) : (
                <div key={`ask-${moment}`} className="joe-unroll">
                  <div className="joe-sheet">
                    <p className="font-joe text-2xl leading-snug font-medium text-balance">
                      {moment}
                    </p>
                    <div className="mt-4 flex gap-5">
                      <button
                        type="button"
                        className="joe-ink"
                        onClick={() => setAnswers([...answers, true])}
                      >
                        That's me
                      </button>
                      <button
                        type="button"
                        className="joe-link"
                        onClick={() => setAnswers([...answers, false])}
                      >
                        Not me
                      </button>
                    </div>
                  </div>
                </div>
              ),
            )}
        </div>
        <p className="mt-8 text-center">
          <Link href="/sign-in" className="text-[var(--quiet)] underline underline-offset-4">
            I've been here before
          </Link>
        </p>
      </div>
    </main>
  );
}
