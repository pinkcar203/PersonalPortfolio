import Link from "next/link";
import { ChromeName } from "@/components/ChromeName";
import { Guestbook, Visits } from "@/components/Guestbook";
import { Marquee } from "@/components/Marquee";
import { OffDuty } from "@/components/OffDuty";
import { OsWindow } from "@/components/OsWindow";
import { PixelIcon } from "@/components/PixelIcon";
import { RepCounter } from "@/components/RepCounter";
import { Scramble } from "@/components/Scramble";
import { badges, fullName, now, offDuty, pitch, sections } from "@/data/desk";
import { projects } from "@/data/projects";
import { links, story, tools } from "@/data/site";

const promise = "Quietly, reliably, and without anyone having to think about it.";
const files = sections.filter((s) => s.id !== "demo");

export default function Home() {
  return (
    <main id="main">
      <div className="sky">
      <div className="hero">
        <div className="hero-name">
          <ChromeName>{fullName}</ChromeName>
          <p className="sticker burst" aria-hidden="true"><span>AI that just works</span></p>
        </div>
        <div className="hero-copy">
          <p className="pitch">{pitch}</p>
          <p className="now">{now}</p>
          <p className="row">
            <a className="gel" href="#projects">See projects</a>
            <a className="gel cyan" href="#demo">Live demo</a>
            <a className="gel quiet" href="#contact">Contact</a>
          </p>
          <ul className="icons" aria-label="Desktop">
            {files.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}><PixelIcon name={s.icon} size={48} /><span>{s.file}</span></a>
              </li>
            ))}
          </ul>
        </div>
        <OsWindow title="off_duty.exe" icon="cookie" className="slot-off">
          <OffDuty />
          <p>{offDuty}</p>
        </OsWindow>
      </div>

      </div>
      <Marquee />

      <div className="desk">
        <OsWindow id="story" title="story.txt" icon="text" className="slot-story">
          <Scramble id="story-title">I make AI that just works</Scramble>
          <p className="promise">
            {promise.split(" ").map((w, i) => <span key={i}>{w} </span>)}
          </p>
          <ol className="story">
            {story.map((s) => (
              <li key={s.title}>
                <p className="when">{s.when}</p>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                {s.points && <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>}
              </li>
            ))}
          </ol>
        </OsWindow>

        <OsWindow title="installed_programs" icon="case" className="slot-tools">
          <h2 className="small-title">What I work with</h2>
          <dl className="tools">
            {tools.map(([name, list]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{list}</dd>
              </div>
            ))}
          </dl>
        </OsWindow>

        <section id="projects" className="slot stack" tabIndex={-1} aria-label="Projects">
          <Scramble>Two things I built</Scramble>
          {projects.map((p, i) => (
            <OsWindow key={p.slug} title={`projects.exe / ${p.slug}`} icon={i ? "exe" : "dumbbell"} className="card">
              <div className="card-copy">
                <h3><Link href={`/projects/${p.slug}/`}>{p.title}</Link></h3>
                <p>{p.summary}</p>
                <p className="used">{p.stack.slice(0, 5).join(", ")}</p>
                <p className="row">
                  {p.demo && <a className="gel cyan" href={p.demo.slice(1)}>Try the demo</a>}
                  {p.repo && <a className="gel cyan" href={p.repo}>See the code</a>}
                  <Link className="gel quiet" href={`/projects/${p.slug}/`}>How it works</Link>
                </p>
              </div>
              <ol className="flow" aria-label="How data moves through it">
                {p.flow.map(([step, what], n) => (
                  <li key={step} style={{ "--at": n } as React.CSSProperties}><strong>{step}</strong> {what}</li>
                ))}
              </ol>
            </OsWindow>
          ))}
        </section>

        <OsWindow id="demo" title="rep_counter.exe" icon="dumbbell" className="slot-demo">
          <div className="demo-head">
            <div>
              <Scramble>Can you fool my rep counter?</Scramble>
              <p>Drag the weight. This is a small version of how Fitness Companion counts reps, rebuilt for this page.</p>
            </div>
            <p className="works">Mini version: the app’s trained form models aren’t running here</p>
          </div>
          <RepCounter />
        </OsWindow>

        <div className="left">
        <OsWindow id="notes" title="notes.doc" icon="notes" className="slot-notes">
          <Scramble>Notes</Scramble>
          <p>Short reads on two engineering decisions.</p>
          <ul className="notes">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link href={`/projects/${p.slug}/#problem`}>{p.problem.note}</Link>
                <span>{p.title}</span>
              </li>
            ))}
          </ul>
        </OsWindow>
        <div className="end">
          <ul className="badges" aria-label="Badges">
            {badges.map(([a, b]) => <li key={b}>{a} <strong>{b}</strong></li>)}
          </ul>
          <Visits />
        </div>
        </div>

        <OsWindow id="contact" title="guestbook" icon="book" className="slot-contact">
          <Scramble>Building something interesting?</Scramble>
          <p>I’d love to hear about it. Sign the guestbook, or go straight to the links.</p>
          <ul className="links">
            <li><a href={`mailto:${links.email}`}>Email me</a></li>
            <li><a href={links.linkedin}>LinkedIn</a></li>
            <li><a href={links.github}>GitHub</a></li>
            <li><a href={`mailto:${links.email}?subject=${encodeURIComponent("Could you send me your résumé?")}`}>Ask for my résumé</a></li>
          </ul>
          <Guestbook />
        </OsWindow>
      </div>
    </main>
  );
}
