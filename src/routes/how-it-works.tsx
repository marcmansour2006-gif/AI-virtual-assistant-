import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Apple, BookOpen, FileText, Lightbulb, MessageCircle, Siren, UserRound, type LucideIcon } from "lucide-react";
import { PageIntro } from "@/components/bedside/layout";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How it works — Bedside" },
      { name: "description", content: "How a Bedside session works: choose a case, talk or act, get feedback from the meter and Assistant, and review your report." },
      { property: "og:title", content: "How it works — Bedside" },
      { property: "og:url", content: "/how-it-works" },
    ],
    links: [{ rel: "canonical", href: "/how-it-works" }],
  }),
  component: Guide,
});

const STEPS: [LucideIcon, string, string][] = [
  [UserRound, "Choose a case", "Open the practice library and pick a fictional patient."],
  [BookOpen, "Read the situation and goal", "The top bar shows the patient, the category and the meter goal."],
  [MessageCircle, "Type your conversation or actions", "Talk to the patient, or in ER type the actions you'd order."],
  [Lightbulb, "Receive feedback", "After each message the meter moves, and the Assistant flags mistakes."],
  [FileText, "Review your report", "Select End & see report when you're done."],
];
const METERS: [LucideIcon, string, string, string][] = [
  [Activity, "text-cat-physio", "Patient anxiety", "Physiotherapy and General Medicine. Lower is better: calm, clear, empathetic steps bring it down."],
  [Siren, "text-cat-er", "Patient stability + vitals", "ER. Higher is better. A dark monitor shows simulated heart rate, blood pressure and SpO₂, updated after each action."],
  [Apple, "text-cat-nutrition", "Plan fit", "Nutrition. Higher is better: asking the right questions and proposing a suitable plan raise it."],
];

function Guide() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageIntro eyebrow="Guide" title="How it works">Each case has a meter, a goal and a list of expected steps in priority order. The AI scores every message only against those steps and the case's listed mistakes.</PageIntro>

      <h2 className="mt-10 text-xl font-bold">A session, step by step</h2>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map(([I, t, d], i) => (
          <li key={t} className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2"><I className="h-5 w-5 text-primary" /><span className="text-xs font-semibold text-muted-foreground">Step {i + 1}</span></div><div className="mt-2 font-semibold">{t}</div><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>
        ))}
      </ol>
      <p className="mt-4 max-w-3xl text-sm text-muted-foreground">A session ends only when you select <b className="text-foreground">End & see report</b>. When the meter reaches its goal, a message tells you that you can finish. Leaving a session you've started asks for confirmation first.</p>

      <h2 className="mt-12 text-xl font-bold">The meters</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {METERS.map(([I, col, t, d]) => <div key={t} className="rounded-2xl border bg-card p-5"><I className={`h-6 w-6 ${col}`} /><h3 className="mt-3 font-bold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></div>)}
      </div>
      <p className="mt-4 max-w-3xl text-sm text-muted-foreground">The meter turns green as it gets close to the goal, amber in between and red when far away, whichever direction is better. After each message a small +/− number shows how much it moved. Meters are simulation feedback, not a validated clinical assessment.</p>

      <div className="mt-12 grid gap-3 md:grid-cols-2">
        <section className="rounded-2xl border border-l-4 border-l-purple bg-card p-5">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Lightbulb className="h-5 w-5 text-purple" /> Assistant feedback</h2>
          <p className="mt-2 text-sm text-muted-foreground">When a message matches one of the case's listed mistakes or is out of order, the Assistant card appears. It quotes what you said and explains why it's a problem, including what was expected. Select <b className="text-foreground">Got it</b> to close it.</p>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="flex items-center gap-2 text-xl font-bold"><FileText className="h-5 w-5 text-primary" /> The report</h2>
          <p className="mt-2 text-sm text-muted-foreground">Shows how far you got toward the goal as a percentage, a line chart of the meter for each message, the mistakes flagged, what you did well, and the case's expected steps. You can try the case again or choose another patient.</p>
        </section>
      </div>
      <Link to="/practice" className="mt-10 inline-flex h-11 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90">Start practising</Link>
    </div>
  );
}
