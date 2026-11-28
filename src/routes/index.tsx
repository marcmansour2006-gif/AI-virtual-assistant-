import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Gauge, HeartPulse, Lightbulb, MessageCircle } from "lucide-react";
import { CAT, DISCIPLINES, SKILL, SLUG, casesFor } from "@/components/bedside/kit";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bedside — practise the conversation before the real one" },
      { name: "description", content: "An AI patient simulator for health students to practise communication, emergency decisions and nutrition planning with instant feedback." },
      { property: "og:title", content: "Bedside — practise the conversation before the real one" },
      { property: "og:description", content: "An AI patient simulator for health students, with instant feedback." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-2 md:pb-24 md:pt-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><HeartPulse className="h-3.5 w-3.5" /> AI patient simulator</span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight md:text-6xl">Practise the conversation before the real one.</h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">An AI patient simulator for health students to practise communication, emergency decisions and personalised nutrition planning with instant feedback.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/practice" className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/90">Start practising <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/how-it-works" className="inline-flex h-12 items-center rounded-xl border bg-card px-6 font-semibold transition hover:bg-secondary">See how it works</Link>
          </div>
        </div>
        <figure className="relative mx-auto w-full max-w-md" aria-label="Illustrative preview">
          <div className="rounded-2xl border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-2"><div className="h-8 w-8 rounded-full bg-cat-physio" /><div className="h-3 w-24 rounded-full bg-muted" /></div>
            <div className="mt-4 space-y-2">
              <div className="h-9 w-3/4 rounded-2xl rounded-bl-md bg-secondary" />
              <div className="ml-auto h-9 w-2/3 rounded-2xl rounded-br-md bg-primary/80" />
              <div className="h-9 w-1/2 rounded-2xl rounded-bl-md bg-secondary" />
            </div>
          </div>
          <div className="absolute -right-2 top-6 hidden w-20 flex-col items-center rounded-2xl border bg-card p-3 shadow-soft sm:flex">
            <Gauge className="h-5 w-5 text-primary" />
            <div className="relative mt-2 h-24 w-4 overflow-hidden rounded-full bg-muted"><div className="absolute bottom-0 h-2/3 w-full rounded-full bg-good" /></div>
          </div>
          <div className="relative -mt-4 ml-6 rounded-2xl border border-l-4 border-l-purple bg-card p-4 shadow-soft sm:w-4/5">
            <div className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-purple" /><div className="h-3 w-20 rounded-full bg-purple-soft" /></div>
            <div className="mt-2 h-2.5 w-full rounded-full bg-muted" /><div className="mt-1.5 h-2.5 w-2/3 rounded-full bg-muted" />
          </div>
          <figcaption className="mt-3 text-center text-xs text-muted-foreground">Illustrative preview</figcaption>
        </figure>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-bold">Four ways to practise</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DISCIPLINES.map((d) => { const s = CAT[d]; const I = s.icon; const n = casesFor(d).length; return (
            <Link key={d} to="/practice/$category" params={{ category: SLUG[d] }} className="group rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
              <div className={`grid h-12 w-12 place-items-center rounded-xl ${s.bg} transition group-hover:scale-105`}><I className="h-6 w-6 text-primary-foreground" /></div>
              <h3 className="mt-4 text-lg font-bold">{d}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{SKILL[d]}</p>
              <p className={`mt-4 text-sm font-semibold ${s.text}`}>{n} case{n === 1 ? "" : "s"} →</p>
            </Link>
          ); })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [MessageCircle, "Talk or act", "Type what you'd say to the patient, or the actions you'd take in an emergency."],
            [Gauge, "Live meter", "Each case has its own meter that moves after every message, toward or away from the goal."],
            [FileText, "Report", "End the session for a summary: score, meter over time, mistakes and what went well."],
          ].map(([I, t, d]) => { const Icon = I as typeof Gauge; return (
            <div key={t as string} className="rounded-2xl border bg-card p-5"><Icon className="h-6 w-6 text-primary" /><h3 className="mt-3 font-bold">{t as string}</h3><p className="mt-1 text-sm text-muted-foreground">{d as string}</p></div>
          ); })}
        </div>
        <Link to="/how-it-works" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Read the full guide <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </>
  );
}
