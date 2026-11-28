import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { CAT, SKILL, casesFor, disciplineFromSlug } from "@/components/bedside/kit";
import { CaseCard, ComingSoonCard } from "@/components/bedside/case-card";

export const Route = createFileRoute("/practice/$category")({
  loader: ({ params }) => {
    const d = disciplineFromSlug(params.category);
    if (!d) throw notFound();
    return { discipline: d };
  },
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.discipline} cases — TRACE` },
          { name: "description", content: `${SKILL[loaderData.discipline]} Practise ${loaderData.discipline} cases with an AI patient.` },
          { property: "og:title", content: `${loaderData.discipline} cases — TRACE` },
          { property: "og:url", content: `/practice/${params.category}` },
        ]
      : [{ title: "Category not found — TRACE" }, { name: "robots", content: "noindex" }],
    links: [{ rel: "canonical", href: `/practice/${params.category}` }],
  }),
  component: CategoryPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Category not found</h1>
      <Link to="/practice" className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">Back to the practice library</Link>
    </div>
  ),
  errorComponent: () => <div className="p-10 text-center">This page didn't load. <Link to="/practice" className="text-primary underline">Back to the library</Link></div>,
});

function CategoryPage() {
  const { discipline: d } = Route.useLoaderData();
  const s = CAT[d]; const I = s.icon;
  return (
    <div className="trace-wrap trace-library">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link><ChevronRight className="h-4 w-4" />
        <Link to="/practice" className="hover:text-foreground">Practise</Link><ChevronRight className="h-4 w-4" />
        <span aria-current="page" className="font-medium text-foreground">{d}</span>
      </nav>
      <div className="mt-5 flex items-center gap-4">
        <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${s.bg}`}><I className="h-7 w-7 text-primary-foreground" /></div>
        <div className="min-w-0"><h1 className="text-3xl font-extrabold tracking-tight">{d}</h1><p className="text-muted-foreground">{SKILL[d]}</p></div>
      </div>
      <p className="trace-draft-note">Clinical content is a draft requiring expert review.</p>
      <div className="trace-rows mt-8">
        {casesFor(d).map((c) => <CaseCard key={c.id} c={c} />)}
        <ComingSoonCard />
      </div>
    </div>
  );
}
