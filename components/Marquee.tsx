"use client";

import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/PixelIcon";
import { marquee } from "@/data/desk";
import { reduced, usePref } from "@/lib/prefs";

/** Drifts on its own and picks up speed with the scroll. */
export function Marquee() {
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const recruiter = usePref("mode", "os") === "recruiter";

  useEffect(() => {
    if (paused || recruiter || reduced()) return;
    let frame = 0;
    let last = 0;
    let x = 0;
    let y = scrollY;
    let push = 0;
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      push += ((Math.abs(scrollY - y) / Math.max(dt, 0.008)) * 0.25 - push) * Math.min(1, dt * 6);
      y = scrollY;
      const half = strip.current!.scrollWidth / 2;
      x = (x + (45 + Math.min(700, push)) * dt) % half;
      strip.current!.style.transform = `translate3d(${-x}px,0,0)`;
      frame = requestAnimationFrame(loop);
    };
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      last = performance.now();
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    });
    watch.observe(root.current!);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused, recruiter]);

  const line = [...marquee, ...marquee];
  return (
    <div ref={root} className="marquee">
      <div ref={strip} aria-hidden="true">
        {[...line, ...line].map((m, i) => (
          <span key={i}>{m} <PixelIcon name="star" /></span>
        ))}
      </div>
      <button type="button" className="btn" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
    </div>
  );
}
