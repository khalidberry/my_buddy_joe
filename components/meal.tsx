"use client";
import { useState } from "react";
import { lookAtMeal } from "@/ai/actions";

const LONGEST_SIDE = 1024;

/** Redraws the photo small. That also drops everything hidden in it, like where it was taken. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7).split(",")[1];
}

/** Snap a meal or type it. Joe lists what he sees and the person fixes it. He never rates food. */
export function Meal({
  meals,
  onSave,
  onClose,
}: {
  meals: string[];
  onSave: (meals: string[]) => void;
  onClose: () => void;
}) {
  const [foods, setFoods] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<"idle" | "looking" | "seen" | "lost">("idle");

  const snap = async (file: File | undefined) => {
    if (!file) return;
    setState("looking");
    try {
      const seen = await lookAtMeal(await shrink(file));
      if (seen) setFoods((f) => [...new Set([...f, ...seen])]);
      setState(seen ? "seen" : "lost");
    } catch {
      setState("lost");
    }
  };
  const add = () => {
    const food = typed.trim().toLowerCase();
    if (food) setFoods((f) => [...new Set([...f, food])]);
    setTyped("");
  };

  return (
    <div className="grid gap-5">
      <p className="joe-say">{state === "seen" ? "Did I get that right?" : "What did you eat?"}</p>
      <label
        className={`joe-press justify-self-start focus-within:outline-3 focus-within:outline-offset-3 ${state === "looking" ? "pointer-events-none" : ""}`}
      >
        {state === "looking" ? "Having a look…" : "Snap it"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={state === "looking"}
          onChange={(e) => {
            snap(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <p aria-live="polite" className={state === "lost" ? "" : "sr-only"}>
        {state === "lost" && "I couldn't make that one out. Type it instead?"}
        {state === "seen" && `Joe sees ${foods.join(", ")}`}
      </p>
      {foods.length > 0 && (
        <ul className="flex flex-wrap gap-2.5">
          {foods.map((food) => (
            <li key={food}>
              <button
                type="button"
                className="joe-choice"
                aria-label={`Remove ${food}`}
                onClick={() => setFoods(foods.filter((f) => f !== food))}
              >
                {food} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex max-w-md gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="sr-only" htmlFor="food">
          Type a food
        </label>
        <input
          id="food"
          className="joe-write"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="or type it: toast"
          maxLength={40}
        />
        <button type="submit" className="joe-choice">
          Add
        </button>
      </form>
      <p className="max-w-prose text-base text-[var(--quiet)]">
        I write it down. I don't do good foods and bad foods. An AI (Claude) reads the photo, and I
        don't keep it.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {foods.length > 0 && (
          <button
            type="button"
            className="joe-press"
            onClick={() => onSave([...new Set([...meals, ...foods])].slice(0, 20))}
          >
            Put it on today's sheet
          </button>
        )}
        <button type="button" className="joe-link" onClick={onClose}>
          Never mind
        </button>
      </div>
    </div>
  );
}
