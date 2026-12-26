"use client";

import { useEffect, useRef, useState } from "react";
import { BENT, CLOSED, OPEN, STRAIGHT, lift, newCounter, read, shake } from "@/lib/reps";

const STEP = 1000 / 30;
const SAMPLES = 150;
const REP_MS = 2600;
const ELBOW = { x: 150, y: 210 };
const FOREARM = 138;
const W = 600;
const H = 220;

const y = (angle: number) => H - ((angle - 15) / 175) * H;
const line = (points: number[]) =>
  points.map((a, i) => `${(((i + SAMPLES - points.length) / (SAMPLES - 1)) * W).toFixed(1)},${y(a).toFixed(1)}`).join(" ");
const start = () => ({ counter: newCounter(), raw: [] as number[], smooth: [] as number[] });

export function RepCounter() {
  const root = useRef<HTMLDivElement>(null);
  const arm = useRef<SVGSVGElement>(null);
  const live = useRef({ angle: STRAIGHT, shaky: true, auto: 0, dragging: false });
  const [angle, setAngle] = useState(STRAIGHT);
  const [shaky, setShaky] = useState(true);
  const [view, setView] = useState(start);

  useEffect(() => {
    let timer = 0;
    let greeted = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      const l = live.current;
      if (l.auto > 0) {
        l.auto = Math.max(0, l.auto - STEP);
        l.angle = lift((REP_MS - (l.auto % REP_MS || (l.auto ? REP_MS : 0))) / REP_MS);
        if (!l.auto) l.angle = STRAIGHT;
        setAngle(Math.round(l.angle));
      }
      const raw = l.angle + shake(l.shaky ? 34 : 2);
      setView((v) => {
        const counter = read(v.counter, raw);
        return {
          counter,
          raw: [...v.raw, raw].slice(-SAMPLES),
          smooth: [...v.smooth, counter.smooth].slice(-SAMPLES),
        };
      });
    };
    const watch = new IntersectionObserver(
      ([e]) => {
        window.clearInterval(timer);
        if (!e.isIntersecting) return;
        if (!greeted) {
          greeted = true;
          live.current.auto = REP_MS;
        }
        timer = window.setInterval(tick, STEP);
      },
      { threshold: 0.35 },
    );
    watch.observe(root.current!);
    return () => {
      watch.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  const set = (value: number) => {
    live.current.auto = 0;
    live.current.angle = Math.min(STRAIGHT, Math.max(BENT, value));
    setAngle(Math.round(live.current.angle));
  };
  const drag = (e: React.PointerEvent) => {
    if (!live.current.dragging) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(arm.current!.getScreenCTM()!.inverse());
    const fromDown = (Math.atan2(p.x - ELBOW.x, p.y - ELBOW.y) * 180) / Math.PI;
    // Left of straight down is still a straight arm, and past straight up is still fully bent.
    set(fromDown < -90 ? BENT : 180 - fromDown);
  };
  const stop = () => (live.current.dragging = false);

  const { counter } = view;
  const swing = 180 - angle;

  return (
    <div ref={root} className="reps">
      <div className="arm">
        <svg
          ref={arm}
          viewBox="0 0 340 400"
          aria-hidden="true"
          onPointerDown={(e) => {
            live.current.dragging = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={drag}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <path className="mount" d="M60 24H240" />
          <path className="limb" d={`M${ELBOW.x} 36V${ELBOW.y}`} />
          <g transform={`rotate(${-swing} ${ELBOW.x} ${ELBOW.y})`}>
            <path className="limb" d={`M${ELBOW.x} ${ELBOW.y}V${ELBOW.y + FOREARM}`} />
            <g className="weight" transform={`translate(${ELBOW.x} ${ELBOW.y + FOREARM})`}>
              <path className="grip" d="M-52 0H52" />
              <rect x="-62" y="-34" width="22" height="68" rx="6" />
              <rect x="40" y="-34" width="22" height="68" rx="6" />
              <rect x="-76" y="-22" width="12" height="44" rx="5" />
              <rect x="64" y="-22" width="12" height="44" rx="5" />
            </g>
          </g>
          <circle className="joint" cx={ELBOW.x} cy="36" r="11" />
          <circle className="joint" cx={ELBOW.x} cy={ELBOW.y} r="13" />
        </svg>
        <div className="field">
          <label htmlFor="lift">Lift the weight</label>
          <output htmlFor="lift">{angle}°</output>
          <input
            id="lift"
            type="range"
            min={0}
            max={STRAIGHT - BENT}
            value={STRAIGHT - angle}
            aria-valuetext={`${angle} degrees at the joint`}
            onChange={(e) => set(STRAIGHT - Number(e.target.value))}
          />
        </div>
      </div>

      <div className="signal">
        <dl className="counts">
          <div>
            <dt>Reps counted</dt>
            <dd data-testid="reps">{counter.reps}</dd>
          </div>
          <div className="naive">
            <dt>If you trust the raw signal</dt>
            <dd data-testid="naive">{counter.naive}</dd>
          </div>
        </dl>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Joint angle over time. The raw reading jumps around; the smoothed one is steady.">
          <path className="limit" d={`M0 ${y(OPEN)}H${W}M0 ${y(CLOSED)}H${W}`} />
          <polyline className="raw" points={line(view.raw)} />
          <polyline className="smooth" points={line(view.smooth)} />
        </svg>
        <ul className="key">
          <li className="key-raw">Raw angle</li>
          <li className="key-smooth">Smoothed</li>
          <li className="key-limit">Must cross both to count</li>
        </ul>
        <div className="actions">
          <button type="button" className="button" onClick={() => (live.current.auto = REP_MS)}>Do a rep</button>
          <button
            type="button"
            className="button quiet"
            aria-pressed={shaky}
            onClick={() => {
              live.current.shaky = !shaky;
              setShaky(!shaky);
            }}
          >
            Shaky camera: {shaky ? "on" : "off"}
          </button>
          <button type="button" className="button quiet" onClick={() => setView(start())}>Reset</button>
        </div>
      </div>
    </div>
  );
}
