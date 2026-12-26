"use client";

import { useEffect, useRef, useState } from "react";
import { plain, reduced } from "@/lib/prefs";

const POOL = "abcdefghijklmnopqrstuvwxyz";
const MS = 380;

/** A section title that decodes itself once, the first time it is seen. */
export function Scramble({ children, id }: { children: string; id?: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  const [shown, setShown] = useState(children);

  useEffect(() => {
    let frame = 0;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        if (reduced() || plain()) return;
        const from = performance.now();
        const step = (t: number) => {
          const done = Math.max(0, Math.min(1, (t - from) / MS)) * children.length;
          setShown([...children].map((c, i) => (i < done || !/[a-z]/.test(c) ? c : POOL[Math.floor(Math.random() * 26)])).join(""));
          if (done < children.length) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 1 },
    );
    watch.observe(root.current!);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [children]);

  // The real words hold the space, so nothing around them moves.
  return (
    <h2 ref={root} id={id} className="scramble" data-busy={shown !== children || undefined}>
      <span>{children}</span>
      {shown !== children && <span aria-hidden="true">{shown}</span>}
    </h2>
  );
}
