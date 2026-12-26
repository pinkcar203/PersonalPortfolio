"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/PixelIcon";
import { sections } from "@/data/desk";
import { reduced, setPref, setRecruiter, usePref } from "@/lib/prefs";

export function Taskbar() {
  const root = useRef<HTMLElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [time, setTime] = useState("");
  const path = usePathname();
  const recruiter = usePref("mode", "os") === "recruiter";
  const light = usePref("theme", "dark") === "light";
  const sound = usePref("sound", "off") === "on";

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    tick();
    const timer = setInterval(tick, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // The window crossing the middle of the screen is the current one.
    const watch = new IntersectionObserver(
      (all) => all.forEach((e) => setActive((now) => (e.isIntersecting ? e.target.id : now === e.target.id ? "" : now))),
      { rootMargin: "-45% 0px -54% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) watch.observe(el);
    });
    return () => {
      watch.disconnect();
      setActive("");
    };
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      start.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const toggles = [
    { name: "Recruiter mode", icon: "case", on: recruiter, flip: () => setRecruiter(!recruiter) },
    { name: "Light theme", icon: "sun", on: light, flip: () => setPref("theme", light ? "dark" : "light") },
    { name: "Sounds", icon: "sound", on: sound, flip: () => setPref("sound", sound ? "off" : "on") },
  ] as const;

  const restart = () => {
    dialog.current?.close();
    setPref("theme", light ? "dark" : "light");
    scrollTo({ top: 0, behavior: "instant" });
    if (!reduced() && !recruiter) document.documentElement.dataset.boot = "on";
  };

  return (
    <footer ref={root} className="task">
      <button ref={start} type="button" className="btn start" aria-expanded={open} aria-controls="start-menu" onClick={() => setOpen(!open)}>
        <PixelIcon name="star" size={16} /> PRI
      </button>
      <div id="start-menu" className="menu" hidden={!open}>
        <p className="menu-side" aria-hidden="true">Prithika OS</p>
        <ul onClick={(e) => (e.target as Element).closest("a, .off-switch") && setOpen(false)}>
          {sections.map((s) => (
            <li key={s.id}>
              <Link href={`/#${s.id}`}><PixelIcon name={s.icon} /> {s.label}</Link>
            </li>
          ))}
          <li className="rule" />
          {toggles.map((t) => (
            <li key={t.name} className={t.name === "Recruiter mode" ? "narrow" : undefined}>
              <button type="button" aria-pressed={t.on} onClick={t.flip}>
                <PixelIcon name={t.icon} /> {t.name} <span className="onoff">{t.on ? "on" : "off"}</span>
              </button>
            </li>
          ))}
          <li className="rule" />
          <li>
            <button type="button" className="off-switch" onClick={() => dialog.current?.showModal()}>
              <PixelIcon name="power" /> Shut down
            </button>
          </li>
        </ul>
      </div>
      <nav aria-label="Windows">
        <ul>
          {sections.map((s) => (
            <li key={s.id}>
              <Link className="btn" href={`/#${s.id}`} aria-label={s.file} aria-current={active === s.id ? "true" : undefined}>
                <PixelIcon name={s.icon} size={16} /> <span>{s.file}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <button type="button" className="btn recruiter" aria-pressed={recruiter} onClick={toggles[0].flip}>
        <PixelIcon name="case" size={16} /> Recruiter mode
      </button>
      <time className="clock" suppressHydrationWarning>{time.split(" ")[0]}<span> {time.split(" ")[1]}</span></time>
      <dialog ref={dialog} className="win ask" aria-labelledby="off-title">
        <div className="bar"><PixelIcon name="power" size={16} /><span className="bar-title">Shut down</span></div>
        <div className="body">
          <h2 id="off-title">Leaving already?</h2>
          <p>The cookies aren’t done yet. Restart instead, and it comes back in {light ? "the dark" : "the light"}.</p>
          <p className="row">
            <button type="button" className="gel" onClick={restart}>Restart</button>
            <button type="button" className="gel quiet" onClick={() => dialog.current?.close()}>Stay</button>
          </p>
        </div>
      </dialog>
    </footer>
  );
}
