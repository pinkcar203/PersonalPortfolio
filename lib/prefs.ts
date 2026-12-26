import { useSyncExternalStore } from "react";

/** Choices live on <html data-…>, so CSS sees them before React starts. */
export type Pref = "theme" | "mode" | "sound";
const EVENT = "pri:prefs";

export function setPref(key: Pref, value: string) {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(`pri-${key}`, value);
  } catch {
    // Private browsing can refuse storage; the choice still holds for this page.
  }
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (f: () => void) => {
  window.addEventListener(EVENT, f);
  return () => window.removeEventListener(EVENT, f);
};

export const usePref = (key: Pref, fallback: string) =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset[key] ?? fallback,
    () => fallback,
  );

/** Recruiter mode opens on the light theme, and leaving it brings the dark desktop back. */
export function setRecruiter(on: boolean) {
  setPref("mode", on ? "recruiter" : "os");
  setPref("theme", on ? "light" : "dark");
}

export const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const plain = () => document.documentElement.dataset.mode === "recruiter";
