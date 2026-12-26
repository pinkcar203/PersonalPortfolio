"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { paths } from "@/lib/icons";
import { plain, reduced } from "@/lib/prefs";

/** Windows further down launch as you reach them, and the project steps light up in order. */
function useArrivals(path: string) {
  useEffect(() => {
    if (reduced()) return;
    const flows = new IntersectionObserver(
      (all) => all.forEach((e) => (e.target as HTMLElement).toggleAttribute("data-run", e.isIntersecting)),
      { threshold: 0.6 },
    );
    document.querySelectorAll(".flow").forEach((f) => flows.observe(f));

    const waiting = [...document.querySelectorAll<HTMLElement>(".slot > .win")].filter((w) => w.getBoundingClientRect().top > innerHeight);
    const launch = new IntersectionObserver(
      (all) =>
        all.forEach((e) => {
          if (!e.isIntersecting) return;
          const win = e.target as HTMLElement;
          launch.unobserve(win);
          win.removeAttribute("data-waiting");
          // Coming from below it launches; scrolled back up to, it is simply there.
          if (e.boundingClientRect.top < 0 || plain()) return;
          win.animate(
            [
              { scale: "0.82 0.5", opacity: 0 },
              { opacity: 1, offset: 0.35 },
              { scale: "1.012", offset: 0.72 },
              { scale: "1", opacity: 1 },
            ],
            { duration: 380, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
          );
        }),
      { rootMargin: "0px 0px -14% 0px" },
    );
    waiting.forEach((w) => {
      w.setAttribute("data-waiting", "");
      launch.observe(w);
    });
    return () => {
      flows.disconnect();
      launch.disconnect();
      waiting.forEach((w) => w.removeAttribute("data-waiting"));
    };
  }, [path]);
}

/** Page-wide touches: sparkles in the hero, buttons that lean toward the mouse, optional clicks. */
export function Effects() {
  useArrivals(usePathname());
  useEffect(() => {
    const calm = reduced();
    const pool: HTMLElement[] = [];
    let next = 0;
    let sx = 0;
    let sy = 0;
    let leaning: HTMLElement | null = null;
    const layer = document.createElement("div");
    layer.className = "sparkles";
    layer.setAttribute("aria-hidden", "true");
    const star = `<svg viewBox="0 0 16 16">${paths("star").map(([ink, d]) => `<path class="ink-${ink}" d="${d}"/>`).join("")}</svg>`;
    if (!calm) {
      for (let i = 0; i < 16; i++) {
        const s = document.createElement("i");
        s.innerHTML = star;
        layer.append(s);
        pool.push(s);
      }
      document.body.append(layer);
    }

    const sparkle = (x: number, y: number) => {
      if (Math.hypot(x - sx, y - sy) < 26) return;
      sx = x;
      sy = y;
      const size = 0.5 + Math.random() * 0.9;
      const at = `translate(${x + 6 + Math.random() * 14}px, ${y + 6 + Math.random() * 14}px)`;
      pool[next++ % pool.length].animate(
        [
          { transform: `${at} scale(0.3)`, opacity: 1 },
          { transform: `${at} scale(${size})`, opacity: 1, offset: 0.3 },
          { transform: `${at} translateY(22px) scale(0.2)`, opacity: 0 },
        ],
        { duration: 400, easing: "ease-out" },
      );
    };
    const move = (e: PointerEvent) => {
      if (calm || plain()) return;
      const el = e.target as Element;
      if (el.closest?.(".hero") && !el.closest("a, button, .win")) sparkle(e.clientX, e.clientY);
      if (e.pointerType !== "mouse") return;
      const gel = el.closest?.<HTMLElement>(".gel") ?? null;
      if (leaning && leaning !== gel) leaning.style.translate = "";
      leaning = gel;
      if (!gel) return;
      const r = gel.getBoundingClientRect();
      gel.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 8}px ${((e.clientY - r.top) / r.height - 0.5) * 6}px`;
    };

    let audio: AudioContext | undefined;
    const click = (e: MouseEvent) => {
      if (document.documentElement.dataset.sound !== "on" || plain()) return;
      if (!(e.target as Element).closest?.("a, button")) return;
      audio ??= new AudioContext();
      const t = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1400, t);
      osc.frequency.exponentialRampToValueAtTime(500, t + 0.04);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.07);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("click", click);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("click", click);
      layer.remove();
      audio?.close();
    };
  }, []);
  return null;
}
