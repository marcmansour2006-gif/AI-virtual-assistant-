import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, FlaskConical, Lightbulb, Mic, MicOff, Play, Send, List, X } from "lucide-react";
import { getCase } from "@/lib/cases";
import { goalReached, meterTone } from "@/lib/meter";
import { SLUG, patientOf } from "@/components/bedside/kit";
import { NoSession } from "@/components/bedside/case-card";
import { useSession } from "@/components/bedside/session-store";
import { PatientVoice } from "@/components/bedside/patient-voice";
import { VoiceConversation } from "@/components/bedside/voice-conversation";

export const Route = createFileRoute("/session/$caseId")({
  head: () => ({ meta: [{ title: "Consultation room — TRACE" }, { name: "robots", content: "noindex" }] }),
  component: SessionPage,
});

function SessionPage() {
  const { caseId } = Route.useParams();
  const c = getCase(caseId);
  const { session, pending, send, start, dismissAssistant } = useSession();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [voiceOn, setVoiceOn] = useState(false);
  const voice = c?.voice ?? "female"; // the voice always matches the patient in the case
  const [finishSignal, setFinishSignal] = useState(0);
  const [labsOpen, setLabsOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "fr">("en");
  const [phase, setPhase] = useState("off");
  const [transcript, setTranscript] = useState(false);
  const continueButton = useRef<HTMLButtonElement>(null);
  const live = session && session.caseId === caseId ? session : null;
  const started = !!live && live.notes.length > 0;
  useEffect(() => { if (live?.assistant) continueButton.current?.focus(); }, [live?.assistant]);
  useBlocker({ shouldBlockFn: ({ next }) => {
    if (!started || next.pathname === `/report/${caseId}` || next.pathname === `/session/${caseId}`) return false;
    return !window.confirm("Leave this session? Your progress will be lost on refresh.");
  }, enableBeforeUnload: started });

  if (!c) return <div className="px-4 py-16"><NoSession title="Case not found" /></div>;
  if (!live) return <div className="px-4 py-16"><NoSession title="No active session" /><p className="mt-4 text-center"><button onClick={() => start(c.id)} className="trace-btn trace-primary">Start “{c.title}”</button></p></div>;
  const p = patientOf(c);
  const atOpening = live.msgs.length === 1;
  // Before the first exchange, show and speak the opening line in the chosen language.
  const reply = atOpening && lang === "fr" && c.opening_fr ? c.opening_fr : live.msgs.filter((m) => m.role === "ai").at(-1)?.text ?? "";
  const lastStudent = live.msgs.filter((m) => m.role === "student").at(-1)?.text;
  const lastNote = live.notes.at(-1);
  const flagged = live.notes.filter((n) => n.mistake);
  const tone = meterTone(live.meter, c.goal_value, c.direction);
  const colour = `var(--trace-${tone === "good" ? "mint" : tone === "warn" ? "amber" : "coral"})`;
  const improved = !!lastNote && lastNote.delta * (c.direction === "lower_is_better" ? -1 : 1) > 0;
  const goalText = `${c.direction === "lower_is_better" ? "Lower" : "Higher"} is better. Goal ${c.goal_value}.`;
  const submit = () => { const text = draft.trim(); if (!text || pending || live.assistant) return; setDraft(""); send(text, (m) => setDraft(m), lang); };
  const phaseLabel = live.assistant ? "Paused by the Assistant" : pending ? "The patient is thinking…" : phase === "listening" ? "Listening to you…" : phase === "speaking" ? `${c.discipline === "ER" ? "Nurse Sam" : p.name} is speaking` : `${c.discipline === "ER" ? "Nurse Sam" : p.name} is waiting`;
  const points = live.history.map((v, i) => `${live.history.length > 1 ? i * 220 / (live.history.length - 1) : 0},${42 - v * .38}`).join(" ");

  return <section className={`trace-session trace-on ${c.discipline === "ER" ? "trace-er" : ""}`} style={{ "--trace-c": `var(--trace-${c.discipline === "Physiotherapy" ? "physio" : c.discipline === "General Medicine" ? "gp" : c.discipline === "ER" ? "er" : "nutri"})` } as CSSProperties}>
    <header className="trace-s-top"><Link className="trace-back" to="/practice/$category" params={{ category: SLUG[c.discipline] }} aria-label="Back to case library"><ArrowLeft size={18} /></Link><h1>{p.name}{p.age && `, ${p.age}`}<span className="trace-chip">{c.discipline}</span></h1><p className="trace-goal">Goal: {c.meter_name.toLowerCase()} {c.direction === "lower_is_better" ? "down" : "up"} to {c.goal_value}</p><button className="trace-end" disabled={pending} onClick={() => navigate({ to: "/report/$caseId", params: { caseId } })}>End & see report</button></header>
    {live.vitals && <div className="trace-vitals" aria-label="Simulated vitals"><div><small>Heart rate</small><b>{live.vitals.hr}<span>bpm</span></b></div><div><small>Blood pressure</small><b>{live.vitals.bp}<span>mmHg</span></b></div><div><small>SpO₂</small><b>{live.vitals.spo2}<span>%</span></b></div><svg viewBox="0 0 600 40" aria-hidden="true"><path d="M0 20h70l8-14 9 28 8-14h95l8-14 9 28 8-14h95l8-14 9 28 8-14h95l8-14 9 28 8-14h70" /></svg></div>}
    <div className="trace-stage">
      <aside className="trace-rail"><div className="trace-box"><h4>Turn</h4><b>{live.notes.length} completed</b><p className="mt-2">{c.title}</p></div>
        <div className="trace-box"><VoiceConversation enabled={voiceOn} onToggle={setVoiceOn} onPhaseChange={setPhase} compact reply={reply} replyKey={`${c.id}:${live.msgs.length}${atOpening ? `:${lang}` : ""}`} language={lang} onLanguageChange={setLang} assistantOpen={!!live.assistant} pending={pending} voice={voice} finishSignal={finishSignal} onSend={(text) => send(text, (m) => setDraft(m), lang)} /></div>
        <div className="trace-box"><h4>Patient voice</h4><b>{voice === "female" ? "Female" : "Male"}</b><p className="mt-1">Matches the patient in this case.</p><details className="mt-4"><summary>Read reply & audio options</summary><PatientVoice key={c.id} text={reply} selectedVoice={voice} onVoiceChange={() => undefined} hideVoiceSelector /></details></div>
        <div className="trace-box"><h4>Scoring</h4><p>Graded against this case’s answer key.</p><Link to="/how-it-works" className="underline">How scoring works</Link></div><p className="trace-draft">Clinical content and feedback are drafts requiring expert review.</p>
      </aside>
      <div className="trace-centre"><div className={`trace-orb ${live.assistant ? "trace-held" : phase === "speaking" ? "trace-speaking" : ""}`} style={{ "--trace-o": colour } as CSSProperties} aria-hidden="true" /><p className="trace-who" aria-live="polite">{phaseLabel}</p><div className="trace-caption" aria-live="polite">{pending ? "…" : `“${reply}”`}</div>{lastStudent && <p className="trace-said">You said: <b>“{lastStudent}”</b></p>}{goalReached(live.meter, c.goal_value, c.direction) && <p className="trace-status">Goal reached. End the session when you’re ready for your debrief.</p>}</div>
      <aside className="trace-gauge" data-testid="meter" style={{ "--trace-g": colour } as CSSProperties}><h4>{c.meter_name}</h4><svg viewBox="0 0 220 124" aria-hidden="true"><path className="trace-track" d="M18 112a92 92 0 0 1 184 0" /><path className="trace-fill" d="M18 112a92 92 0 0 1 184 0" strokeDasharray="289" strokeDashoffset={289 * (1 - live.meter / 100)} /></svg><div className="trace-val">{live.meter}</div>{lastNote && <span className={`trace-delta ${improved ? "trace-good" : ""}`}>{lastNote.delta > 0 ? "+" : ""}{lastNote.delta} this turn</span>}<p>{goalText}</p><svg className="trace-spark" viewBox="0 0 220 44" preserveAspectRatio="none" aria-label="Meter history"><line x1="0" y1={42 - c.goal_value * .38} x2="220" y2={42 - c.goal_value * .38} /><polyline points={points} /></svg>{c.labs && <div className="trace-labs"><button type="button" className="trace-labs-btn" aria-expanded={labsOpen} onClick={() => setLabsOpen(!labsOpen)}>{labsOpen ? "Hide blood tests" : "View blood tests"}</button>{labsOpen && <table aria-label="Blood test results"><tbody>{c.labs.map((l) => <tr key={l.name}><th scope="row">{l.name}</th><td>{l.value}</td></tr>)}</tbody><caption>No other results are available for this station.</caption></table>}</div>}</aside>
    </div>
    {live.error && <p role="status" className="trace-error">{live.error}</p>}
    {transcript && <section className="trace-transcript" aria-label="Conversation transcript"><h2>Conversation transcript</h2>{live.msgs.map((m, i) => <p key={i}><b>{m.role === "student" ? "You" : c.discipline === "ER" ? "Nurse Sam" : p.name}</b>{m.text}</p>)}</section>}
    <div className="trace-dock"><form className="trace-type" onSubmit={(e) => { e.preventDefault(); submit(); }}><input aria-label="Your message" placeholder={c.discipline === "ER" ? "Or type your action" : "Or type what you would say"} value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)} disabled={pending || !!live.assistant} /><button className="trace-round" aria-label="Send" disabled={pending || !!live.assistant || !draft.trim()}><Send size={19} /></button></form><div className="trace-mic"><button type="button" className={voiceOn && phase === "listening" ? "trace-mic-live" : ""} aria-label={!voiceOn ? "Start voice conversation" : phase === "listening" ? "Done speaking, send to the patient" : "Tap to speak"} disabled={!!live.assistant || (voiceOn && phase !== "listening" && phase !== "idle")} onClick={() => { if (!voiceOn) setVoiceOn(true); else setFinishSignal((n) => n + 1); }}>{voiceOn && phase === "listening" ? <Send /> : <Mic />}</button><span className="trace-mic-label">{!voiceOn ? "Start voice conversation" : phase === "listening" ? "Recording. Tap to send." : phase === "idle" && !pending && !live.assistant ? "Your turn. Tap the mic to speak." : phaseLabel}</span>{voiceOn && <button type="button" className="trace-mic-end" onClick={() => setVoiceOn(false)}><MicOff size={14} /> End voice conversation</button>}</div><div className="trace-right">{c.labs && <button type="button" className="trace-pill" aria-expanded={labsOpen} onClick={() => setLabsOpen(!labsOpen)}><FlaskConical size={18} />{labsOpen ? "Hide blood tests" : "View blood tests"}</button>}<button type="button" className="trace-round" aria-label="Show transcript" aria-pressed={transcript} onClick={() => setTranscript(!transcript)}><List size={20} /></button></div></div>
    <button className="trace-transcript-toggle" aria-expanded={transcript} onClick={() => setTranscript(!transcript)}>{transcript ? "Hide conversation transcript" : "Show conversation transcript"}</button>
    <div className="trace-coach">
      {coachOpen && !live.assistant && <div className="trace-coach-card" role="dialog" aria-label="Assistant">
        <div className="trace-coach-head"><b>Assistant</b><button type="button" aria-label="Close" onClick={() => setCoachOpen(false)}><X size={16} /></button></div>
        {flagged.length === 0 ? <p>I am following this conversation. If you say or do something the case marks as a mistake, I will pause the session and show you a better way.</p> : <>
          <p className="trace-coach-count">{flagged.length} point{flagged.length === 1 ? "" : "s"} raised so far. Latest:</p>
          <p className="trace-q">“{flagged.at(-1)!.mistake!.quote}”</p>
          <p>{flagged.at(-1)!.mistake!.why}</p>
          <p className="trace-t">{flagged.at(-1)!.mistake!.better}</p>
        </>}
      </div>}
      <button type="button" className={`trace-coach-orb ${live.assistant ? "trace-coach-active" : ""}`} aria-label="Assistant" aria-expanded={coachOpen} onClick={() => setCoachOpen(!coachOpen)}><Lightbulb size={24} />{flagged.length > 0 && <span className="trace-coach-badge">{flagged.length}</span>}</button>
      <span className="trace-coach-label">Assistant</span>
    </div>
    {live.assistant && <div className="trace-pause" role="dialog" aria-modal="true" aria-labelledby="assistant-title" onKeyDown={(e) => { if (e.key === "Tab") { e.preventDefault(); continueButton.current?.focus(); } }}><div className="trace-pause-card"><div className="trace-state"><span className="trace-bars"><i /><i /></span>Session paused. The patient is waiting.</div><h2 id="assistant-title">The Assistant stepped in</h2><dl><dt>What you said</dt><dd className="trace-q">“{live.assistant.quote}”</dd><dt>Why it’s a problem</dt><dd>{live.assistant.why}</dd><dt>Try instead</dt><dd className="trace-t">{live.assistant.better}</dd></dl><button ref={continueButton} onClick={dismissAssistant} className="trace-btn"><Play size={18} />{voiceOn ? "Continue and hear the reply" : "Continue"}</button><p className="trace-foot">Feedback follows the case’s answer key. Draft requiring expert review.</p></div></div>}
  </section>;
}
