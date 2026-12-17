"use client";
import Link from "next/link";
import { useState } from "react";
import { MOMENTS, openingReply } from "@/lib/copy";
import { Bedside } from "./joe/bedside";

export function OpeningTable() {
  const [mine, setMine] = useState<string[]>([]);
  const toggle = (m: string) =>
    setMine((now) => (now.includes(m) ? now.filter((x) => x !== m) : [...now, m]));

  return (
    <main className="flex min-h-dvh flex-col overflow-hidden">
      <div className="mx-auto w-full relative z-10 max-w-3xl px-6 pt-7 sm:pt-16">
        <h1 className="font-joe text-[2rem] leading-tight font-semibold sm:text-5xl">
          Tap every one that's happened to you.
        </h1>
        <ul className="mt-4 grid sm:mt-7 sm:gap-1">
          {MOMENTS.map((m) => (
            <li key={m}>
              <label className="group flex cursor-pointer items-start gap-4 py-2 text-lg leading-snug sm:py-2.5 text-[var(--quiet)] transition-colors hover:text-[var(--say)] has-checked:text-[var(--press)] sm:text-2xl">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={mine.includes(m)}
                  onChange={() => toggle(m)}
                />
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center border-2 border-dashed border-[var(--line)] transition-all peer-checked:-rotate-6 peer-checked:border-solid peer-checked:border-paper peer-checked:bg-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[var(--press)]">
                  <svg
                    viewBox="0 0 20 20"
                    className="size-5 opacity-0 group-has-checked:opacity-100"
                    aria-hidden="true"
                  >
                    <path
                      d="M4,11 l4,4 l8,-10"
                      fill="none"
                      stroke="#2f7d6b"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                {m}
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-3 min-h-32" aria-live="polite">
          {mine.length > 0 && (
            <div className="joe-rise" key={mine.length}>
              <p className="font-joe text-xl leading-snug font-semibold sm:text-3xl">
                {openingReply(mine.length)}
              </p>
              <p className="text-base text-[var(--quiet)] sm:text-lg">
                I'm Joe. I'm the spare roll.
              </p>
            </div>
          )}
          <Link href="/sign-up" className="joe-press mt-3">
            {mine.length > 0 ? "Come in" : "None of these"}
          </Link>
        </div>
      </div>
      <Bedside smile={0.12 + mine.length * 0.22} />
    </main>
  );
}
