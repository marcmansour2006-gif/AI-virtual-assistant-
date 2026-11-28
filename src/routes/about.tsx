import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, GraduationCap, ShieldCheck } from "lucide-react";
import { PageIntro } from "@/components/bedside/layout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Bedside" },
      { name: "description", content: "Bedside is an educational prototype for simulated patient practice. All patients are fictional." },
      { property: "og:title", content: "About — Bedside" },
      { property: "og:url", content: "/about" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageIntro eyebrow="About" title="About Bedside">Bedside lets health students rehearse patient encounters with an AI patient before meeting real ones: explaining and reassuring, diagnosing, acting fast in an emergency, and building a nutrition plan.</PageIntro>
      <h2 className="mt-10 text-xl font-bold">Who it's for</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5"><GraduationCap className="h-6 w-6 text-primary" /><h3 className="mt-3 font-bold">Health students</h3><p className="mt-1 text-sm text-muted-foreground">Practise patient encounters in a safe, simulated space.</p></div>
        <div className="rounded-2xl border bg-card p-5"><BookOpen className="h-6 w-6 text-purple" /><h3 className="mt-3 font-bold">Educators</h3><p className="mt-1 text-sm text-muted-foreground">Explore case-based learning with structured cases and expected steps in priority order.</p></div>
      </div>
      <section className="mt-10 rounded-2xl bg-foreground p-6 text-background sm:p-8">
        <h2 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="h-6 w-6 text-primary" /> Responsible practice</h2>
        <ul className="mt-4 space-y-1.5 text-lg font-semibold"><li>All patients are fictional.</li><li>Clinical content is a draft requiring expert review.</li></ul>
        <p className="mt-3 max-w-2xl opacity-80">Bedside is an educational prototype for simulated practice. Enter fictional information only, never real patient details. Meters are simulation feedback, not a validated clinical assessment.</p>
      </section>
      <p className="mt-8 text-sm text-muted-foreground">Questions? See the <Link to="/faq" className="font-semibold text-primary hover:underline">FAQ</Link>.</p>
    </div>
  );
}
