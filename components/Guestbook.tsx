"use client";

import { useSyncExternalStore } from "react";
import { links } from "@/data/site";

export function Guestbook() {
  return (
    <form
      className="guest"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const subject = encodeURIComponent(`Guestbook: hello from ${form.get("name")}`);
        location.href = `mailto:${links.email}?subject=${subject}&body=${encodeURIComponent(String(form.get("message")))}`;
      }}
    >
      <label>
        Your name
        <input name="name" autoComplete="name" required />
      </label>
      <label>
        Your message
        <textarea name="message" rows={4} required />
      </label>
      <button type="submit" className="gel">Sign the guestbook</button>
      <p className="hint">This opens your email app with the message filled in.</p>
    </form>
  );
}

let counted = 0;
function countVisit() {
  if (counted) return counted;
  try {
    counted = Number(localStorage.getItem("pri-visits") ?? 0) + (sessionStorage.getItem("pri-counted") ? 0 : 1);
    localStorage.setItem("pri-visits", String(counted));
    sessionStorage.setItem("pri-counted", "1");
  } catch {
    counted = 1;
  }
  return counted;
}
const never = () => () => {};

export function Visits() {
  const n = useSyncExternalStore(never, countVisit, () => 0);
  return (
    <p className="visits">
      <span>Times you have visited</span>
      <span className="digits" aria-hidden="true">
        {[...String(n).padStart(6, "0")].map((d, i) => <span key={i}>{d}</span>)}
      </span>
      <span className="sr">{n}</span>
    </p>
  );
}
