import { useEffect, useRef, useState } from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Animates a number from its previous value to the target.
// Honours prefers-reduced-motion by jumping straight to the target.
const useCountUp = (target, duration = 700) => {
  const [value, setValue] = useState(0);
  const valueRef = useRef(0);
  const frameRef = useRef(null);

  useEffect(() => {
    const from = valueRef.current;
    const to = Number(target) || 0;

    if (prefersReducedMotion() || from === to) {
      frameRef.current = requestAnimationFrame(() => {
        valueRef.current = to;
        setValue(to);
      });

      return () => cancelAnimationFrame(frameRef.current);
    }

    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (to - from) * eased);

      valueRef.current = next;
      setValue(next);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      }
    };

    frameRef.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frameRef.current);
  }, [target, duration]);

  return value;
};

export default useCountUp;
