import Link from "next/link";
import { CityHero } from "@/components/CityHero";
import { RepCounter } from "@/components/RepCounter";
import { projects } from "@/data/projects";
import { links, story, tools } from "@/data/site";

export default function Home() {
  return (
    <main id="main">
      <CityHero />

      <section id="story" className="wrap" tabIndex={-1} aria-labelledby="story-title">
        <h2 id="story-title">I make AI that just works</h2>
        <p className="intro">Quietly, reliably, and without anyone having to think about it.</p>
        <ol className="story">
          {story.map((s) => (
            <li key={s.title}>
              <p className="when">{s.when}</p>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                {s.points && <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>}
              </div>
            </li>
          ))}
        </ol>
        <div className="tools">
          <h3>What I work with</h3>
          <dl>
            {tools.map(([name, list]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{list}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="projects" className="band" tabIndex={-1} aria-labelledby="projects-title">
        <div className="wrap">
          <h2 id="projects-title">Can you fool my rep counter?</h2>
          <p className="intro">
            Drag the weight. This is a small version of how Fitness Companion counts reps, rebuilt for this page. The app’s trained form models aren’t running here.
          </p>
          <RepCounter />
        </div>
      </section>

      <section className="wrap work" aria-label="More projects">
        {projects.map((p) => (
          <article key={p.slug}>
            <h3>
              <Link href={`/projects/${p.slug}/`}>{p.title}</Link>
            </h3>
            <div>
              <p>{p.summary}</p>
              <p className="stack">{p.stack.slice(0, 5).join(", ")}</p>
            </div>
            <p className="figure">
              <strong>{p.results[0].value}</strong> {p.results[0].label}
            </p>
          </article>
        ))}
      </section>

      <section id="notes" className="wrap" tabIndex={-1} aria-labelledby="notes-title">
        <h2 id="notes-title">Notes</h2>
        <p className="intro">Short reads on two engineering decisions.</p>
        <ul className="notes">
          {projects.map((p) => (
            <li key={p.slug}>
              <Link href={`/projects/${p.slug}/#problem`}>{p.problem.note}</Link>
              <span>{p.title}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="contact" tabIndex={-1} aria-labelledby="contact-title">
        <div className="wrap">
          <h2 id="contact-title">Building something interesting? I’d love to hear about it.</h2>
          <a className="button" href={`mailto:${links.email}`}>Email me</a>
          <ul>
            <li><a href={links.linkedin}>LinkedIn</a></li>
            <li><a href={links.github}>GitHub</a></li>
          </ul>
        </div>
      </section>
    </main>
  );
}
