"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { City } from "@/lib/city/scene";
import { ZONES } from "@/lib/city/layout";
import { Joystick } from "./Joystick";

const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CityHero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const city = useRef<City | null>(null);
  const labels = useRef<Record<string, HTMLButtonElement | null>>({});
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const zoneNow = useRef<string | null>(null);
  const [zone, setZone] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const [offDuty, setOffDuty] = useState(false);

  const open = useCallback((id: string) => {
    const section = document.getElementById(id);
    section?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
    section?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    let gone = false;
    let watch: IntersectionObserver | undefined;
    let seen = true;
    const onHide = () => city.current?.run(seen && !document.hidden);
    import("@/lib/city/scene")
      .then(({ createCity }) => {
        const host = root.current;
        if (gone || !canvas.current || !host) return;
        city.current = createCity({
          canvas: canvas.current,
          small: window.matchMedia("(pointer: coarse), (max-width: 700px)").matches,
          still: reduced(),
          onZone(id) {
            zoneNow.current = id;
            setZone(id);
          },
          textEdge() {
            const p = host.querySelector<HTMLElement>(".city-copy p")!;
            return { right: p.offsetLeft + p.offsetWidth, bottom: p.offsetTop + p.offsetHeight };
          },
          onMoved: () => setMoved(true),
          onLens(x, y, r) {
            host.style.setProperty("--lens-x", `${x}px`);
            host.style.setProperty("--lens-y", `${y}px`);
            host.style.setProperty("--lens-r", `${r}px`);
          },
          onLabel(id, at) {
            const el = labels.current[id];
            if (!el) return;
            el.style.visibility = at ? "visible" : "hidden";
            if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
          },
        });
        watch = new IntersectionObserver(([e]) => {
          seen = e.isIntersecting;
          onHide();
        });
        watch.observe(host);
        document.addEventListener("visibilitychange", onHide);
        setState("ready");
      })
      .catch(() => !gone && setState("failed"));
    return () => {
      gone = true;
      watch?.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      city.current?.dispose();
      city.current = null;
    };
  }, []);

  /* Tests and the curious can read where the walker is. */
  useEffect(() => {
    if (state !== "ready") return;
    const id = window.setInterval(() => {
      const at = city.current?.where();
      if (at && root.current) root.current.dataset.at = `${at.x.toFixed(1)},${at.z.toFixed(1)}`;
    }, 200);
    return () => window.clearInterval(id);
  }, [state]);

  useEffect(() => {
    if (state !== "ready") return;
    const held = new Set<string>();
    const steer = () => {
      let x = 0;
      let y = 0;
      held.forEach((k) => {
        x += KEYS[k][0];
        y += KEYS[k][1];
      });
      city.current?.steer(Math.sign(x), Math.sign(y));
    };
    /* Only take the keys while the city fills most of the screen, so arrows still scroll the page below. */
    const inCity = () => (root.current?.getBoundingClientRect().bottom ?? 0) > window.innerHeight * 0.6;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !inCity()) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, select")) return;
      if (e.code in KEYS) {
        e.preventDefault();
        held.add(e.code);
        steer();
      }
      const at = zoneNow.current;
      const control = (e.target as HTMLElement).closest?.<HTMLElement>("a, button");
      // A sign keeps focus after it is clicked, so on arrival Enter should open its section, not walk again.
      if (e.code === "Enter" && at && (!control || control.dataset.zone === at)) {
        e.preventDefault();
        open(at);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (held.delete(e.code)) steer();
    };
    const drop = () => {
      held.clear();
      steer();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => {
      drop();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", drop);
    };
  }, [state, open]);

  const point = (e: React.PointerEvent | React.MouseEvent) => {
    const r = root.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const here = ZONES.find((z) => z.id === zone);

  return (
    <section
      ref={root}
      className="city"
      data-state={state}
      data-moved={moved}
      data-off-duty={offDuty}
      aria-label="Prithika’s city"
      onPointerMove={(e) => city.current?.pointer(...point(e))}
      onPointerLeave={(e) => e.pointerType === "mouse" && city.current?.pointerLeft()}
    >
      <canvas ref={canvas} aria-hidden="true" onClick={(e) => city.current?.walkToPoint(...point(e))} />

      <div className="city-copy">
        <h1>Prithika</h1>
        <p>AI engineer building things real people use.</p>
      </div>
      <div className="city-copy city-copy-day" aria-hidden="true">
        <span className="city-name">Prithika</span>
        <p>Off the clock, I love to travel, gym and bake.</p>
      </div>

      {state === "ready" && (
        <>
          {ZONES.map((z) => (
            <button
              key={z.id}
              ref={(el) => void (labels.current[z.id] = el)}
              type="button"
              className="sign"
              data-zone={z.id}
              aria-label={`Walk to ${z.label}`}
              onClick={() => city.current?.walkTo(z.id)}
            >
              {z.label}
            </button>
          ))}

          <div className="city-foot">
            <p className="hint">
              <span className="for-mouse">Walk with WASD or the arrow keys, or click where you want to go.</span>
              <span className="for-touch">Use the stick, or tap where you want to go.</span>
            </p>
            <button
              type="button"
              className="switch"
              aria-pressed={offDuty}
              onClick={() => {
                city.current?.offDuty(!offDuty);
                setOffDuty(!offDuty);
              }}
            >
              {offDuty ? "Back to work" : "See me off duty"}
            </button>
          </div>
          <Joystick onSteer={(x, y) => city.current?.steer(x, y)} />
        </>
      )}

      <div className="arrival" aria-live="polite">
        {here && (
          <button key={here.id} type="button" className="button" onClick={() => open(here.id)}>
            Open {here.label.toLowerCase()} <kbd>Enter</kbd>
          </button>
        )}
      </div>
    </section>
  );
}
