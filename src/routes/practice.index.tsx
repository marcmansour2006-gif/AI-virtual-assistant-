import { createFileRoute, Link } from "@tanstack/react-router";
import { CASES } from "@/lib/cases";
import { DISCIPLINES, SLUG, casesFor, disciplineFromSlug } from "@/components/bedside/kit";
import { CaseCard, ComingSoonCard } from "@/components/bedside/case-card";
import { PageIntro } from "@/components/bedside/layout";

export const Route = createFileRoute("/practice/")({
  validateSearch: (s: Record<string, unknown>): { category?: string } => (typeof s["category"] === "string" ? { category: s["category"] } : {}),
  head: () => ({
    meta: [
      { title: "Practice library — TRACE" },
      { name: "description", content: "Choose a fictional patient case in physiotherapy, general medicine, ER or nutrition." },
      { property: "og:title", content: "Practice library — TRACE" },
      { property: "og:url", content: "/practice" },
    ],
    links: [{ rel: "canonical", href: "/practice" }],
  }),
  component: Library,
});

const chip = "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition";

function Library() {
  const { category } = Route.useSearch();
  const active = category ? disciplineFromSlug(category) : undefined;
  const list = active ? casesFor(active) : CASES;
  return (
    <div className="trace-wrap trace-library">
      <PageIntro eyebrow="Practice library" title="Who would you like to see?">Pick a room, then a patient. Read the situation and start the conversation. Every case is fictional and a draft requiring expert review.</PageIntro>

      <div className="trace-tabs" role="group" aria-label="Filter by category">
        <Link to="/practice" search={{}} className={`${chip} ${!active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`} aria-pressed={!active}>All <span className="opacity-70">{CASES.length}</span></Link>
        {DISCIPLINES.map((d) => { const on = active === d; return (
          <Link key={d} to="/practice" search={{ category: SLUG[d] }} resetScroll={false} className={`${chip} ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`} aria-pressed={on}>{d} <span className="opacity-70">{casesFor(d).length}</span></Link>
        ); })}
      </div>

      <div className="trace-rows">
        {list.map((c) => <CaseCard key={c.id} c={c} />)}
        <ComingSoonCard />
      </div>
    </div>
  );
}
