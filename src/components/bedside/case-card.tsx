import { Link } from "@tanstack/react-router";
import type { CaseDef } from "@/lib/cases";
import { Avatar, CAT, patientOf } from "./kit";
import { useSession } from "./session-store";

export function CaseCard({ c }: { c: CaseDef }) {
  const { start } = useSession();
  const p = patientOf(c);
  const S = CAT[c.discipline];
  return (
    <article className="flex flex-col gap-3 rounded-2xl border bg-card p-5 transition hover:border-primary/40 hover:shadow-soft">
      <div className="flex items-center gap-3">
        <Avatar text={p.initials} d={c.discipline} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold">{p.name}{p.age && <span className="font-normal text-muted-foreground">, {p.age}</span>}</h3>
          <p className="truncate text-sm text-muted-foreground">{c.title}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${S.soft} ${S.text}`}>{c.discipline}</span>
      </div>
      <p className="text-sm text-muted-foreground">{c.brief}</p>
      <p className="text-xs text-muted-foreground">Meter: <b className="text-foreground">{c.meter_name}</b> · goal {c.goal_value}</p>
      <Link to="/session/$caseId" params={{ caseId: c.id }} onClick={() => start(c.id)} className="mt-auto inline-flex h-10 items-center self-start rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">Start session</Link>
    </article>
  );
}

export function ComingSoonCard() {
  return <div className="grid min-h-28 place-items-center rounded-2xl border-2 border-dashed p-5 text-sm font-semibold text-muted-foreground opacity-70" aria-disabled="true">More cases coming soon</div>;
}

export function NoSession({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">There's no active session for this page. Sessions aren't saved, so a refresh or a shared link starts from the library.</p>
      <Link to="/practice" className="mt-5 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Back to the practice library</Link>
    </div>
  );
}
