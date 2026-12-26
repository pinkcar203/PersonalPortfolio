import Link from "next/link";
import { sections } from "@/data/desk";

export const SiteHeader = () => (
  <header className="top">
    <a className="skip" href="#main">Skip to content</a>
    <nav aria-label="Main">
      <Link className="home" href="/">Prithika</Link>
      <ul>
        {sections.map((s) => (
          <li key={s.id} data-id={s.id}>
            <Link href={`/#${s.id}`}>{s.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  </header>
);
