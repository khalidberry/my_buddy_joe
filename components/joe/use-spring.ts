"use client";
import { useEffect, useRef, useState } from "react";

/** Moves a number towards its target with a little bounce, like a real grin. */
export function useSpring(target: number) {
  const [value, setValue] = useState(target);
  const state = useRef({ value: target, velocity: 0 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      state.current = { value: target, velocity: 0 };
      setValue(target);
      return;
    }
    let frame = 0;
    const step = () => {
      const s = state.current;
      s.velocity = (s.velocity + (target - s.value) * 0.14) * 0.74;
      s.value += s.velocity;
      if (Math.abs(target - s.value) < 0.002 && Math.abs(s.velocity) < 0.002) {
        s.value = target;
        setValue(target);
        return;
      }
      setValue(s.value);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}
