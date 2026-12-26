"use client";

import { useEffect } from "react";
import { paths } from "@/lib/icons";
import { plain, reduced } from "@/lib/prefs";

/** Page-wide touches: sparkles in the hero, buttons that lean toward the mouse, optional clicks. */
export function Effects() {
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
