import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Lightbulb, Play, Send } from "lucide-react";
import { getCase } from "@/lib/cases";
import { goalReached } from "@/lib/meter";
import { Avatar, CAT, Meter, SLUG, VitalsPanel, patientOf } from "@/components/bedside/kit";
import { NoSession } from "@/components/bedside/case-card";
import { useSession } from "@/components/bedside/session-store";
import { PatientVoice } from "@/components/bedside/patient-voice";
import { VoiceConversation } from "@/components/bedside/voice-conversation";

export const Route = createFileRoute("/session/$caseId")({
  head: () => ({ meta: [{ title: "Session — Bedside" }, { name: "robots", content: "noindex" }] }),
  component: SessionPage,
});

function SessionPage() {
  const { caseId } = Route.useParams();
  const c = getCase(caseId);
  const { session, pending, send, start, dismissAssistant } = useSession();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [voiceOn, setVoiceOn] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const live = session && session.caseId === caseId ? session : null;
  const started = !!live && live.notes.length > 0;
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [live?.msgs.length, pending]);

  useBlocker({
    shouldBlockFn: ({ next }) => {
      if (!started || next.pathname === `/report/${caseId}` || next.pathname === `/session/${caseId}`) return false;
      return !window.confirm("Leave this session? Your progress will be lost.");
    },
    enableBeforeUnload: started,
  });

  if (!c) return <div className="px-4 py-16"><NoSession title="Case not found" /></div>;
  if (!live) return (
    <div className="px-4 py-16">
      <NoSession title="No active session" />
      <p className="mt-4 text-center text-sm"><button onClick={() => start(c.id)} className="font-semibold text-primary hover:underline">Start “{c.title}” from the beginning</button></p>
    </div>
  );

  const p = patientOf(c); const S = CAT[c.discipline];
  const submit = () => { const t = draft.trim(); if (!t || pending) return; setDraft(""); send(t, (m) => setDraft(m)); };
  const placeholder = c.discipline === "ER" ? "Type your action, e.g. 'Check airway'" : c.discipline === "Nutrition" ? "Ask a question or propose a plan" : "Say something to the patient";
  const lastNote = live.notes[live.notes.length - 1];
  const goalText = `${c.direction === "lower_is_better" ? "Bring" : "Raise"} ${c.meter_name.toLowerCase()} ${c.direction === "lower_is_better" ? "down" : "up"} to ${c.goal_value}`;

  return (
    <div className="bg-secondary/40">
      <div className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
          <Link to="/practice/$category" params={{ category: SLUG[c.discipline] }} aria-label="Back to case library" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl transition hover:bg-secondary"><ArrowLeft className="h-5 w-5" /></Link>
          <Avatar text={p.initials} d={c.discipline} size="h-10 w-10" />
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2"><span className="truncate font-bold">{p.name}{p.age && `, ${p.age}`}</span><span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold sm:inline ${S.soft} ${S.text}`}>{c.discipline}</span></h1>
            <p className="truncate text-xs text-muted-foreground">Goal: {goalText}</p>
          </div>
          <button onClick={() => navigate({ to: "/report/$caseId", params: { caseId } })} className="h-10 shrink-0 rounded-xl border px-3 text-sm font-semibold transition hover:bg-secondary">End & see report</button>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_200px]">
        <div className="lg:hidden"><Meter c={c} value={live.meter} delta={lastNote?.delta} k={live.notes.length} /></div>
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-sm text-muted-foreground">Clinical content and feedback are drafts requiring expert review.</p>
          {live.vitals && <VitalsPanel v={live.vitals} />}
          <VoiceConversation
            enabled={voiceOn}
            onToggle={setVoiceOn}
            reply={live.msgs.filter((message) => message.role === "ai").at(-1)?.text ?? ""}
            replyKey={`${c.id}:${live.msgs.length}`}
            assistantOpen={!!live.assistant}
            pending={pending}
            voice={c.voice}
            onSend={(t) => send(t, (m) => setDraft(m))}
          />
          {!voiceOn && <PatientVoice key={c.id} text={live.msgs.filter((message) => message.role === "ai").at(-1)?.text ?? ""} />}
          {goalReached(live.meter, c.goal_value, c.direction) && <p className="rounded-xl bg-good/15 p-3 text-sm font-medium">Goal reached. You can end the case and see your report.</p>}
          <div className="flex min-h-[360px] flex-1 flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5" aria-live="polite">
            {live.msgs.map((x, i) => x.role === "student" ? (
              <div key={i} className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">{x.text}</div>
            ) : (
              <div key={i} className="flex max-w-[85%] items-end gap-2"><Avatar text={p.initials} d={c.discipline} size="h-8 w-8" /><div className="min-w-0 rounded-2xl rounded-bl-md bg-secondary px-4 py-2.5">{x.text}</div></div>
            ))}
            {pending && <div className="flex items-end gap-2"><Avatar text={p.initials} d={c.discipline} size="h-8 w-8" /><div className="flex gap-1 rounded-2xl bg-secondary px-4 py-3.5" aria-label="Typing">{[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${d * 150}ms` }} />)}</div></div>}
            <div ref={end} />
          </div>
          {live.error && <p className="text-sm text-destructive">{live.error}</p>}
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="sticky bottom-2 flex gap-2 rounded-2xl border bg-card p-2 shadow-soft">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} aria-label="Your message" className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base outline-hidden" />
            <button disabled={pending} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"><Send className="h-5 w-5" /></button>
          </form>
        </div>
        <aside className="hidden lg:block"><div className="sticky top-20"><Meter vertical c={c} value={live.meter} delta={lastNote?.delta} k={live.notes.length} /></div></aside>
      </div>

      {live.assistant && (
        <div role="alert" className="animate-slide-in fixed bottom-20 right-4 z-30 w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-l-4 border-l-purple bg-card p-5 shadow-soft">
          <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-full bg-purple-soft"><Lightbulb className="h-5 w-5 text-purple" /></div><strong className="text-purple">Assistant</strong>{voiceOn && <span className="ml-auto rounded-full bg-purple-soft px-2 py-0.5 text-xs font-semibold text-purple">Patient paused</span>}</div>
          <dl className="mt-3 space-y-3 text-sm">
            <div><dt className="text-xs font-semibold uppercase text-muted-foreground">What you said</dt><dd className="mt-0.5 italic">“{live.assistant.quote}”</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Why it's a problem</dt><dd className="mt-0.5">{live.assistant.why}</dd></div>
            <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Try instead</dt><dd className="mt-0.5">{live.assistant.better}</dd></div>
          </dl>
          <button onClick={dismissAssistant} className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-purple text-sm font-semibold text-primary-foreground transition hover:opacity-90">{voiceOn ? <><Play className="h-4 w-4" /> Continue</> : "Got it"}</button>
        </div>
      )}
    </div>
  );
}
