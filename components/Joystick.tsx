"use client";

import { useRef, useState } from "react";

const REACH = 40;

export function Joystick({ onSteer }: { onSteer: (x: number, y: number) => void }) {
  const pad = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const move = (e: React.PointerEvent) => {
    if (!pad.current?.hasPointerCapture(e.pointerId)) return;
    const r = pad.current.getBoundingClientRect();
    let x = e.clientX - r.left - r.width / 2;
    let y = e.clientY - r.top - r.height / 2;
    const over = Math.max(1, Math.hypot(x, y) / REACH);
    x /= over;
    y /= over;
    setKnob({ x, y });
    onSteer(x / REACH, -y / REACH);
  };
  const end = () => {
    setKnob({ x: 0, y: 0 });
    onSteer(0, 0);
  };

  return (
    <div
      ref={pad}
      className="stick"
      data-testid="stick"
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
