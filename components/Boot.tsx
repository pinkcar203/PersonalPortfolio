"use client";

import { useEffect } from "react";
import { boot } from "@/data/desk";

/** Sits over the page for a moment, once per visit. The page is already there underneath. */
export function Boot() {
  useEffect(() => {
    const html = document.documentElement;
    const skip = () => delete html.dataset.boot;
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    window.addEventListener("wheel", skip, { passive: true });
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("wheel", skip);
    };
  }, []);

  return (
    <div className="boot" aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && delete document.documentElement.dataset.boot}>
      <p>PRITHIKA OS</p>
      <dl>
        {boot.map(([what, state]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{state}</dd>
          </div>
        ))}
      </dl>
      <p>Press any key to skip</p>
    </div>
  );
}
