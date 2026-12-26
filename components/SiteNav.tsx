import Link from "next/link";
import { ZONES } from "@/lib/city/layout";

export function SiteNav() {
  return (
    <header className="nav">
      <a className="skip" href="#main">Skip to content</a>
      <nav aria-label="Main">
        <Link className="nav-home" href="/">Prithika</Link>
        <ul>
          {ZONES.map((z) => (
            <li key={z.id}>
              <Link href={`/#${z.id}`}>{z.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
