"use client";

import { useEffect, useRef, useState } from "react";
import { createChrome, type Chrome } from "@/lib/chrome";
import { reduced, usePref } from "@/lib/prefs";

export function ChromeName({ children }: { children: string }) {
  const text = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const recruiter = usePref("mode", "os") === "recruiter";

  useEffect(() => {
    if (recruiter) return;
    let gone = false;
    let chrome: Chrome | null = null;
    const el = text.current!;
    const style = getComputedStyle(el);
    const aim = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0) return;
      const at = (v: number, from: number, size: number, reach: number) => Math.max(-1.2, Math.min(1.2, ((v - from - size / 2) / (size / 2)) * reach));
      chrome?.aim(at(e.clientX, r.left, r.width, 1), at(e.clientY, r.top, r.height, 0.3));
    };
    // Touch screens have no pointer to follow, so the reflection rolls as the page scrolls.
    const roll = () => scrollY < innerHeight && chrome?.aim(0.2 + scrollY / 400, 0.1 + scrollY / 500);
    // Only the first family: the size-matched fallback next to it may not exist on this computer.
    document.fonts.load(`${style.fontWeight} 100px ${style.fontFamily.split(",")[0]}`, children).then(() => {
      if (gone) return;
      chrome = createChrome(canvas.current!, el, children, reduced());
      if (!chrome) return;
      setReady(true);
      window.addEventListener("pointermove", aim, { passive: true });
      if (window.matchMedia("(pointer: coarse)").matches) window.addEventListener("scroll", roll, { passive: true });
    });
    return () => {
      gone = true;
      window.removeEventListener("pointermove", aim);
      window.removeEventListener("scroll", roll);
      chrome?.dispose();
    };
  }, [children, recruiter]);

  return (
    <h1 className="chrome" data-ready={(ready && !recruiter) || undefined}>
      <span ref={text}>{children}</span>
      {!recruiter && <canvas ref={canvas} aria-hidden="true" />}
    </h1>
  );
}
