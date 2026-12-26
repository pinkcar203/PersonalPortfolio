import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OsWindow } from "@/components/OsWindow";
import { projects } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = projects.find((q) => q.slug === slug);
  return { title: p?.title, description: p?.summary };
}

export default async function CaseStudy({ params }: Props) {
  const { slug } = await params;
  const i = projects.findIndex((q) => q.slug === slug);
  if (i < 0) notFound();
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];

  return (
    <main id="main" className="study">
      <OsWindow title={`projects.exe / ${p.slug}`} icon={i ? "exe" : "dumbbell"}>
        <header>
          <h1>{p.title}</h1>
          <p className="pitch">{p.summary}</p>
          <p className="row">
            {p.demo && <Link className="gel cyan" href={p.demo}>Try the demo</Link>}
            {p.repo && <a className="gel cyan" href={p.repo}>See the code</a>}
          </p>
        </header>
        <section>
          <h2>What it is</h2>
          <p>{p.about}</p>
        </section>
        {p.role && (
          <section>
            <h2>My role</h2>
            <p>{p.role}</p>
          </section>
        )}
        <section>
          <h2>What I built</h2>
          <ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul>
        </section>
        <section>
          <h2>Built with</h2>
          <p>{p.stack.join(", ")}</p>
        </section>
      </OsWindow>
      <OsWindow id="problem" title="notes.doc" icon="notes" className="slot-notes">
        <h2>{p.problem.title}</h2>
        <p>{p.problem.text}</p>
      </OsWindow>
      <nav aria-label="More projects" className="row">
        <Link className="gel quiet" href="/#projects">All projects</Link>
        <Link className="gel" href={`/projects/${next.slug}/`}>Next: {next.title}</Link>
      </nav>
    </main>
  );
}
