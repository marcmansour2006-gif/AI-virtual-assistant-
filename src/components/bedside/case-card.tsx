import { Link } from "@tanstack/react-router";
import type { CaseDef } from "@/lib/cases";
import { Avatar, CAT, patientOf } from "./kit";
import { useSession } from "./session-store";

export function CaseCard({ c }: { c: CaseDef }) {
  const { start } = useSession();
  const p = patientOf(c);
  const S = CAT[c.discipline];
  return (
    <article className="trace-row">
        <Avatar text={p.initials} d={c.discipline} />
        <div className="min-w-0">
          <h3 className="truncate font-bold">{p.name}{p.age && <span className="font-normal text-muted-foreground">, {p.age}</span>}</h3>
          <p className="truncate text-sm text-muted-foreground">{c.title}</p>
        </div>
      <p className="trace-situ">{c.brief}</p>
      <div className="trace-m"><small>{c.discipline} · Meter</small><br /><b className={S.text}>{c.meter_name}</b></div>
      <Link to="/session/$caseId" params={{ caseId: c.id }} onClick={() => start(c.id)} className="trace-btn trace-primary trace-small">Start session</Link>
    </article>
  );
}

export function ComingSoonCard() {
  return <div className="trace-row trace-empty" aria-disabled="true"><div className="trace-face">+</div><span>More cases coming soon · supplied by the team</span></div>;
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
