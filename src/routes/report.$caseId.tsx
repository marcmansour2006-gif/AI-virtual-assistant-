import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getCase } from "@/lib/cases";
import { goalReached } from "@/lib/meter";
import { SLUG, patientOf } from "@/components/bedside/kit";
import { NoSession } from "@/components/bedside/case-card";
import { useSession } from "@/components/bedside/session-store";

export const Route = createFileRoute("/report/$caseId")({ head: () => ({ meta: [{ title: "Your debrief — TRACE" }, { name: "robots", content: "noindex" }] }), component: ReportPage });

function ReportPage() {
  const { caseId } = Route.useParams();
  const c = getCase(caseId);
  const { session, start } = useSession();
  const navigate = useNavigate();
  if (!c || !session || session.caseId !== caseId) return <div className="px-4 py-16"><NoSession title="No report to show" /></div>;
  const { meter, notes, history } = session;
  const mistakes = notes.filter((note) => note.mistake);
  const good = notes.filter((note) => !note.mistake && note.delta * (c.direction === "lower_is_better" ? -1 : 1) > 0).slice(0, 3);
  const data = history.map((value, turn) => ({ turn, value, mistake: turn > 0 && !!notes[turn - 1]?.mistake }));
  const p = patientOf(c);
  return <div className="trace-wrap trace-debrief">
    <header className="trace-deb-head"><div><small>Debrief: {p.name}{p.age && `, ${p.age}`} · {c.title}</small><h1>{c.meter_name} from {c.start_value} to <span>{meter}</span>.</h1><p className="mt-4 text-lg text-muted-foreground">{goalReached(meter, c.goal_value, c.direction) ? `Goal reached in ${notes.length} ${notes.length === 1 ? "turn" : "turns"}.` : `${notes.length} ${notes.length === 1 ? "turn" : "turns"} completed. Goal: ${c.goal_value}.`}</p><p className="trace-draft-note">Clinical content and feedback are drafts requiring expert review.</p></div></header>
    <section className="trace-timeline"><h2 className="text-xl mb-5">Your session, turn by turn</h2><div className="trace-chart-container"><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 18, right: 24, left: -12, bottom: 8 }}><CartesianGrid vertical={false} strokeDasharray="3 6" stroke="var(--trace-line)" /><XAxis dataKey="turn" allowDecimals={false} tick={{ fontSize: 12, fill: "var(--trace-muted)" }} /><YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "var(--trace-muted)" }} /><Tooltip /><ReferenceLine y={c.goal_value} stroke="var(--trace-teal)" strokeDasharray="6 7" label={{ value: `Goal ${c.goal_value}`, position: "insideTopRight", fontSize: 12, fill: "var(--trace-teal)" }} /><Line type="linear" dataKey="value" name={c.meter_name} stroke="var(--trace-ink)" strokeWidth={3} dot={(props: any) => <circle key={props.index} cx={props.cx} cy={props.cy} r={props.payload.mistake ? 8 : 4} fill={props.payload.mistake ? "var(--trace-iris)" : "var(--trace-ink)"} />} /></LineChart></ResponsiveContainer></div><div className="trace-key"><span><i style={{ background: "var(--trace-ink)" }} />{c.meter_name} after each turn</span><span><i style={{ background: "var(--trace-iris)" }} />The Assistant stepped in</span></div></section>
    <div className="trace-two"><section className="trace-col"><h2>Where the Assistant paused you</h2>{mistakes.length ? mistakes.map((note, i) => <div key={i} className="trace-item"><p className="trace-q">“{note.mistake?.quote}”</p><p className="mt-3 text-sm text-muted-foreground">{note.mistake?.why}</p><p className="trace-t"><b>Try instead:</b> {note.mistake?.better}</p></div>) : <p className="mt-4 text-muted-foreground">No mistakes flagged in this session.</p>}</section><section className="trace-col"><h2>What worked</h2>{good.length ? good.map((note, i) => <div key={i} className="trace-item trace-ok">{note.text}</div>) : <p className="mt-4 text-muted-foreground">No positive actions recorded yet. Try again and follow the case’s expected steps.</p>}</section></div>
    <details className="mb-8"><summary>Review the answer key</summary><ol className="mt-4 list-decimal space-y-2 pl-6">{c.expected_actions.map((action) => <li key={action}>{action}</li>)}</ol></details>
    <div className="trace-acts"><button className="trace-btn trace-primary" onClick={() => { start(c.id); navigate({ to: "/session/$caseId", params: { caseId: c.id } }); }}>Try this patient again</button><Link className="trace-btn trace-line" to="/practice/$category" params={{ category: SLUG[c.discipline] }}>Choose another patient</Link></div>
  </div>;
}
