import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
    <main id="main" className="wrap study">
      <header>
        <h1>{p.title}</h1>
        <p className="intro">{p.summary}</p>
        {p.repo && <a className="button" href={p.repo}>See the code</a>}
      </header>
      <dl className="results">
        {p.results.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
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
      <section id="problem" className="problem">
        <h2>{p.problem.title}</h2>
        <p>{p.problem.text}</p>
      </section>
      <section>
        <h2>Built with</h2>
        <p>{p.stack.join(", ")}</p>
      </section>
      <nav aria-label="More projects">
        <Link href="/#projects">All projects</Link>
        <Link href={`/projects/${next.slug}/`}>Next: {next.title}</Link>
      </nav>
    </main>
  );
}
