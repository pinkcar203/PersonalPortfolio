"use client";

import { useState } from "react";
import { PixelIcon } from "@/components/PixelIcon";
import type { IconName } from "@/lib/icons";

const scenes: { name: string; icon: IconName; act: string }[] = [
  { name: "Travel", icon: "plane", act: "Take off" },
  { name: "Gym", icon: "dumbbell", act: "Lift" },
  { name: "Bake", icon: "cookie", act: "Take a bite" },
];
const BITES = ["M10 0h6v5h-2v1h-3v-1h-1z", "M12 6h4v6h-3v-1h-2v-3h1z", "M0 9h4v1h1v2h2v4h-7z"];

export function OffDuty() {
  const [scene, setScene] = useState(2);
  const [plays, setPlays] = useState(0);
  const { icon, act } = scenes[scene];
  const bites = icon === "cookie" ? plays % (BITES.length + 1) : 0;

  return (
    <div className="off">
      <div className="screen" data-scene={icon}>
        <span key={`${icon}${icon === "cookie" ? "" : plays}`} data-play={plays > 0 || undefined}>
          <PixelIcon name={icon} size={128} />
          {bites > 0 && (
            <svg className="px bites" viewBox="0 0 16 16" aria-hidden="true">
              {BITES.slice(0, bites).map((d) => <path key={d} d={d} />)}
            </svg>
          )}
        </span>
      </div>
      <div className="off-tabs" role="group" aria-label="Off duty">
        {scenes.map((s, i) => (
          <button
            key={s.name}
            type="button"
            className="btn"
            aria-pressed={i === scene}
            onClick={() => {
              setScene(i);
              setPlays(0);
            }}
          >
            {s.name}
          </button>
        ))}
      </div>
      <button type="button" className="btn act" onClick={() => setPlays(plays + 1)}>
        {bites === BITES.length ? "Bake another" : act}
      </button>
    </div>
  );
}
