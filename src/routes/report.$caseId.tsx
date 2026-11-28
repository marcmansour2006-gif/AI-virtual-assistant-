import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Lightbulb, RotateCcw } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getCase } from "@/lib/cases";
import { goalProgress, goalReached, meterTone } from "@/lib/meter";
import { CAT, SLUG, toneText } from "@/components/bedside/kit";
import { NoSession } from "@/components/bedside/case-card";
import { useSession } from "@/components/bedside/session-store";

export const Route = createFileRoute("/report/$caseId")({
  head: () => ({ meta: [{ title: "Report — Bedside" }, { name: "robots", content: "noindex" }] }),
  component: ReportPage,
});

function ReportPage() {
  const { caseId } = Route.useParams();
  const c = getCase(caseId);
  const { session, start } = useSession();
  const navigate = useNavigate();
  if (!c || !session || session.caseId !== caseId) return <div className="px-4 py-16"><NoSession title="No report to show" /></div>;
  const { meter, notes, history } = session;
  const pct = Math.round(goalProgress(meter, c.start_value, c.goal_value) * 100);
  const mistakes = notes.filter((n) => n.mistake);
  const good = notes.filter((n) => !n.mistake && n.delta * (c.direction === "lower_is_better" ? -1 : 1) > 0);
  const data = history.map((v, i) => ({ turn: i, value: v }));
  const tone = meterTone(meter, c.goal_value, c.direction);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <p className={`text-xs font-semibold uppercase tracking-wider ${CAT[c.discipline].text}`}>{c.discipline} · Report</p>
      <h1 className="mt-2 text-4xl font-extrabold">{c.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Clinical content and feedback are drafts requiring expert review.</p>
      <div className="mt-6 grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-card p-6 text-center border">
          <div className={`text-6xl font-extrabold ${toneText[tone]}`}>{pct}%</div>
          <div className="mt-1 text-sm text-muted-foreground">of the way to the goal</div>
          <div className="mt-3 text-sm"><b>{c.meter_name}</b>: {c.start_value} → {meter}{goalReached(meter, c.goal_value, c.direction) ? " · goal reached" : ""}</div>
        </div>
        <div className="rounded-2xl bg-card p-5 border">
          <div className="text-sm font-semibold">{c.meter_name} over time</div>
          <div className="mt-2 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="turn" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <ReferenceLine y={c.goal_value} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "Goal", fontSize: 11, position: "right" }} />
                <Line type="monotone" dataKey="value" name={c.meter_name} stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl bg-card p-6 border">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Lightbulb className="h-5 w-5 text-purple" /> Mistakes & better versions</h2>
          <ul className="mt-4 space-y-3 text-sm">{mistakes.length ? mistakes.map((n, i) => <li key={i} className="rounded-xl bg-purple-soft p-3"><p className="italic">“{n.mistake?.quote}”</p><p className="mt-1 font-semibold">{n.mistake?.why}</p><p className="mt-2"><b>Try instead:</b> {n.mistake?.better}</p></li>) : <li className="text-muted-foreground">None flagged.</li>}</ul>
        </section>
        <section className="rounded-2xl bg-card p-6 border">
          <h2 className="text-xl font-bold">What you did well</h2>
          <ul className="mt-4 space-y-3 text-sm">{good.length ? good.map((n, i) => <li key={i} className="flex gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-good" />{n.text}</li>) : <li className="text-muted-foreground">Nothing yet — try again and follow the expected steps.</li>}</ul>
        </section>
      </div>
      <section className="mt-5 rounded-2xl bg-card p-6 border">
        <h2 className="text-xl font-bold">Expected steps</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-6 text-sm">{c.expected_actions.map((a) => <li key={a}>{a}</li>)}</ol>
      </section>
      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={() => { start(c.id); navigate({ to: "/session/$caseId", params: { caseId: c.id } }); }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:bg-primary/90"><RotateCcw className="h-4 w-4" /> Try again</button>
        <Link to="/practice/$category" params={{ category: SLUG[c.discipline] }} className="rounded-xl border bg-card px-5 py-3 font-semibold transition hover:bg-secondary">Choose another patient</Link>
      </div>
    </div>
  );
}
