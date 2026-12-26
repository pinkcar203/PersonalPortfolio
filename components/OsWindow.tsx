"use client";

import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/PixelIcon";
import type { IconName } from "@/lib/icons";
import { usePref } from "@/lib/prefs";

type Props = { title: string; icon: IconName; id?: string; className?: string; children: React.ReactNode };
let top = 1;

export function OsWindow({ title, icon, id, className = "", children }: Props) {
  const slot = useRef<HTMLElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const grab = useRef<{ x: number; y: number; minX: number; maxX: number; minY: number; maxY: number } | null>(null);
  const place = useRef({ x: 0, y: 0 });
  const [state, setState] = useState<"open" | "small" | "closed">("open");
  const [wide, setWide] = useState(false);
  const [dragging, setDragging] = useState(false);
  const recruiter = usePref("mode", "os") === "recruiter";
  const shown = recruiter ? "open" : state;

  const raise = () => {
    if (win.current) win.current.style.zIndex = String(++top);
  };
  const move = (x: number, y: number) => {
    place.current = { x, y };
    if (win.current) win.current.style.translate = x || y ? `${x}px ${y}px` : "";
  };

  useEffect(() => {
    if (!id) return;
    // Any link to this window opens it again if it was closed or minimised.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href*='#']");
      if (link?.hash === `#${id}` && link.pathname === location.pathname) setState("open");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [id]);

  useEffect(() => {
    const home = () => move(0, 0);
    window.addEventListener("resize", home);
    return () => window.removeEventListener("resize", home);
  }, []);

  const focus = (selector: string) => requestAnimationFrame(() => slot.current?.querySelector<HTMLElement>(selector)?.focus());

  const down = (e: React.PointerEvent) => {
    if (e.button || recruiter || wide || (e.target as Element).closest("button")) return;
    if (!window.matchMedia("(min-width: 64rem) and (pointer: fine)").matches) return;
    const r = win.current!.getBoundingClientRect();
    const { x, y } = place.current;
    grab.current = {
      x: e.clientX - x,
      y: e.clientY - y,
      minX: x - r.left + 8,
      maxX: x + document.documentElement.clientWidth - r.right - 8,
      minY: -Math.min(320, r.top + scrollY - 56),
      maxY: 320,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const drag = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    move(Math.min(g.maxX, Math.max(g.minX, e.clientX - g.x)), Math.min(g.maxY, Math.max(g.minY, e.clientY - g.y)));
  };
  const drop = () => {
    grab.current = null;
    setDragging(false);
  };
  const maximise = () => {
    move(0, 0);
    setWide(!wide);
  };

  return (
    <section ref={slot} id={id} className={`slot ${className}`} data-wide={(wide && !recruiter) || undefined} tabIndex={id ? -1 : undefined} aria-label={title}>
      {shown === "closed" && (
        <button
          type="button"
          className="reopen"
          onClick={() => {
            setState("open");
            focus(".bar .close");
          }}
        >
          <PixelIcon name={icon} /> Open {title} again
        </button>
      )}
      <div ref={win} className="win" hidden={shown === "closed"} data-small={shown === "small" || undefined} data-dragging={dragging || undefined} onPointerDown={raise}>
        <div
          className="bar"
          onPointerDown={down}
          onPointerMove={drag}
          onPointerUp={drop}
          onPointerCancel={drop}
          onDoubleClick={(e) => !(e.target as Element).closest("button") && maximise()}
        >
          <PixelIcon name={icon} size={16} />
          <span className="bar-title">{title}</span>
          <span className="ctl">
            <button type="button" aria-label={`Minimise ${title}`} aria-expanded={shown !== "small"} onClick={() => setState(state === "small" ? "open" : "small")}>
              <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 7h6v2H1z" /></svg>
            </button>
            <button type="button" className="max" aria-label={`Maximise ${title}`} aria-pressed={wide} onClick={maximise}>
              <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1h8v8H1zM2 3v5h6V3z" fillRule="evenodd" /></svg>
            </button>
            <button
              type="button"
              className="close"
              aria-label={`Close ${title}`}
              onClick={() => {
                move(0, 0);
                setState("closed");
                focus(".reopen");
              }}
            >
              <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1h2l2 2 2-2h2v1L6 5l3 3v1H7L5 7 3 9H1V8l3-3-3-3z" /></svg>
            </button>
          </span>
        </div>
        <div className="fold" inert={shown === "small"}>
          <div className="body">{children}</div>
        </div>
      </div>
    </section>
  );
}
