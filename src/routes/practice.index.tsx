import { createFileRoute, Link } from "@tanstack/react-router";
import { CASES } from "@/lib/cases";
import { CAT, DISCIPLINES, SLUG, casesFor, disciplineFromSlug } from "@/components/bedside/kit";
import { CaseCard, ComingSoonCard } from "@/components/bedside/case-card";
import { PageIntro } from "@/components/bedside/layout";

export const Route = createFileRoute("/practice/")({
  validateSearch: (s: Record<string, unknown>): { category?: string } => (typeof s["category"] === "string" ? { category: s["category"] } : {}),
  head: () => ({
    meta: [
      { title: "Practice library — Bedside" },
      { name: "description", content: "Choose a fictional patient case in physiotherapy, general medicine, ER or nutrition." },
      { property: "og:title", content: "Practice library — Bedside" },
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageIntro eyebrow="Practise" title="Practice library">Pick a fictional patient. Read the situation, then start a session. Some details only come out if you ask the right questions.</PageIntro>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {DISCIPLINES.map((d) => { const s = CAT[d]; const I = s.icon; const n = casesFor(d).length; return (
          <Link key={d} to="/practice/$category" params={{ category: SLUG[d] }} className="flex items-center gap-3 rounded-xl border bg-card p-3 transition hover:border-primary/40">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${s.bg}`}><I className="h-5 w-5 text-primary-foreground" /></div>
            <div className="min-w-0"><div className="truncate font-semibold">{d}</div><div className="text-xs text-muted-foreground">{n} case{n === 1 ? "" : "s"}</div></div>
          </Link>
        ); })}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
        <Link to="/practice" search={{}} className={`${chip} ${!active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`} aria-pressed={!active}>All <span className="opacity-70">{CASES.length}</span></Link>
        {DISCIPLINES.map((d) => { const on = active === d; return (
          <Link key={d} to="/practice" search={{ category: SLUG[d] }} resetScroll={false} className={`${chip} ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`} aria-pressed={on}>{d} <span className="opacity-70">{casesFor(d).length}</span></Link>
        ); })}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => <CaseCard key={c.id} c={c} />)}
        <ComingSoonCard />
      </div>
    </div>
  );
}
