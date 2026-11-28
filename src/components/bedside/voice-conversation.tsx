import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, MicOff, Pause, Play } from "lucide-react";
import { patientSpeech } from "@/lib/speech.functions";

type Phase = "off" | "listening" | "thinking" | "speaking" | "paused" | "idle";
type Lang = "en-US" | "fr-FR";

/* Minimal typing for the browser speech-recognition API (Chrome / Edge). */
interface RecognitionResult { isFinal: boolean; 0: { transcript: string } }
interface RecognitionEvent { resultIndex: number; results: ArrayLike<RecognitionResult> }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const FEMALE = /\b(zira|aria|jenny|sara|susan|hazel|samantha|victoria|karen|moira|tessa|ava|allison|sonia|libby|sophie|eloise|amelie|denise|julie)\b/i;
const MALE = /\b(david|mark|guy|ryan|george|daniel|alex|fred|thomas|liam|oliver|andrew|brian|christopher|james|henri|paul)\b/i;

export interface VoiceConversationProps {
  enabled: boolean;
  onToggle: (on: boolean) => void;
  /** Latest patient/scenario reply. */
  reply: string;
  /** Changes every time a new reply arrives (e.g. number of messages). */
  replyKey: string;
  /** True while the Assistant card is open: the patient's reply is held until it closes. */
  assistantOpen: boolean;
  /** True while Claude is generating the reply. */
  pending: boolean;
  voice: "female" | "male";
  onSend: (text: string) => void;
  compact?: boolean;
  onPhaseChange?: (phase: Phase) => void;
}

/**
 * Hands-free conversation loop:
 * listen → send → (Assistant pauses the patient if there was a mistake) → patient speaks → listen again.
 * ElevenLabs is used when configured; otherwise it falls back to free browser speech. Text always remains visible.
 */
export function VoiceConversation({ enabled, onToggle, reply, replyKey, assistantOpen, pending, voice, onSend, compact, onPhaseChange }: VoiceConversationProps) {
  const [phase, setPhase] = useState<Phase>("off");
  const [interim, setInterim] = useState("");
  const [note, setNote] = useState("");
  const [lang, setLang] = useState<Lang>("en-US");
  const [useEleven, setUseEleven] = useState(true);
  const rec = useRef<Recognition | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const played = useRef<string>("");
  const alive = useRef(false);
  const speak = useServerFn(patientSpeech);
  const supported = getRecognition() !== null;
  useEffect(() => { onPhaseChange?.(phase); }, [phase, onPhaseChange]);

  const stopAudio = () => {
    audio.current?.pause();
    audio.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  const stopListening = () => {
    if (rec.current) { rec.current.onend = null; rec.current.abort(); rec.current = null; }
    setInterim("");
  };

  const listen = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor || !alive.current) return;
    stopListening();
    const r = new Ctor();
    r.lang = lang; r.continuous = false; r.interimResults = true;
    let sent = false;
    r.onresult = (e) => {
      let text = ""; let final = false;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i]![0].transcript;
        if (e.results[i]!.isFinal) final = true;
      }
      setInterim(text);
      if (final && text.trim() && !sent) {
        sent = true;
        rec.current = null;
        r.stop();
        setInterim("");
        setPhase("thinking");
        onSend(text.trim());
      }
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setNote("Microphone access was blocked. Allow the microphone in the browser, or type instead.");
        alive.current = false; onToggle(false);
      }
    };
    // Silence ends recognition: restart while still waiting for the student.
    r.onend = () => { if (!sent && alive.current && rec.current === r) setTimeout(() => alive.current && listen(), 250); };
    rec.current = r;
    try { r.start(); setPhase("listening"); } catch { /* already started */ }
  }, [lang, onSend, onToggle]);

  const afterSpeech = useCallback(() => {
    audio.current = null;
    if (alive.current) listen();
  }, [listen]);

  const speakBrowser = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) { afterSpeech(); return; }
    const s = window.speechSynthesis;
    s.cancel();
    const names = voice === "female" ? FEMALE : MALE;
    const prefix = lang.slice(0, 2);
    const v = s.getVoices();
    const chosen = v.find((x) => x.lang.startsWith(prefix) && names.test(x.name)) ?? v.find((x) => x.lang.startsWith(prefix));
    const u = new SpeechSynthesisUtterance(text);
    if (chosen) u.voice = chosen;
    u.lang = chosen?.lang ?? lang;
    u.rate = 0.97;
    u.onend = afterSpeech;
    u.onerror = afterSpeech;
    s.speak(u);
  }, [afterSpeech, lang, voice]);

  const play = useCallback(async (text: string) => {
    stopListening();
    setPhase("speaking");
    if (useEleven) {
      try {
        const r = await speak({ data: { text: text.slice(0, 1500), voice } });
        if (!alive.current) return;
        if ("audio" in r && r.audio) {
          const a = new Audio(r.audio);
          audio.current = a;
          a.onended = afterSpeech;
          await a.play();
          return;
        }
        setNote(`${"error" in r && r.error ? r.error : "ElevenLabs unavailable."} Using the free browser voice instead.`);
        setUseEleven(false);
      } catch {
        if (!alive.current) return;
        setNote("ElevenLabs could not play. Using the free browser voice instead.");
        setUseEleven(false);
      }
    }
    speakBrowser(text);
  }, [afterSpeech, speak, speakBrowser, useEleven, voice]);

  // Turn the loop on/off.
  useEffect(() => {
    alive.current = enabled;
    if (!enabled) { stopListening(); stopAudio(); setPhase("off"); return; }
    played.current = ""; // the current reply (e.g. the opening line) is spoken first
    return () => { alive.current = false; stopListening(); stopAudio(); };
  }, [enabled]);

  // Drive the loop from the conversation state.
  useEffect(() => {
    if (!enabled) return;
    if (pending) { stopListening(); setPhase("thinking"); return; }
    if (played.current === replyKey) return;
    if (assistantOpen) { stopListening(); stopAudio(); setPhase("paused"); return; }
    played.current = replyKey;
    if (reply) void play(reply); else listen();
  }, [enabled, pending, replyKey, assistantOpen, reply, play, listen]);

  // If a send fails, `pending` drops without a new reply: go back to listening.
  useEffect(() => {
    if (enabled && !pending && phase === "thinking" && played.current === replyKey) listen();
  }, [enabled, pending, phase, replyKey, listen]);

  const label: Record<Phase, string> = {
    off: "Voice conversation is off",
    idle: "Ready",
    listening: "Listening… speak to the patient",
    thinking: "Patient is thinking…",
    speaking: "Patient is speaking…",
    paused: "Paused: read the Assistant, then press Continue",
  };
  const dot: Record<Phase, string> = {
    off: "bg-muted-foreground", idle: "bg-muted-foreground", listening: "bg-destructive animate-pulse",
    thinking: "bg-amber-500 animate-pulse", speaking: "bg-primary animate-pulse", paused: "bg-purple",
  };

  if (!supported) {
    return <p className="rounded-2xl border bg-card p-3 text-sm text-muted-foreground">Voice conversation needs Google Chrome or Microsoft Edge. You can still type.</p>;
  }

  return (
    <section aria-label="Voice conversation" className={`rounded-2xl border bg-card p-3 ${compact ? "trace-voice-settings" : ""}`}>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { setNote(""); onToggle(!enabled); }}
          aria-pressed={enabled}
          className={`flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${enabled ? "bg-destructive text-primary-foreground" : "bg-primary text-primary-foreground hover:bg-primary/90"}`}>
          {enabled ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          {enabled ? "Stop voice conversation" : "Start voice conversation"}
        </button>
        {enabled && phase === "speaking" && (
          <button type="button" onClick={() => { const a = audio.current; if (a) { if (a.paused) void a.play(); else a.pause(); } else if ("speechSynthesis" in window) { const s = window.speechSynthesis; if (s.paused) s.resume(); else s.pause(); } }}
            className="flex h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold">
            <Pause className="h-4 w-4" /><Play className="h-4 w-4" /> Pause / resume
          </button>
        )}
        <label className="flex items-center gap-2 text-sm font-medium">
          Language
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="h-10 rounded-xl border bg-card px-2 text-sm">
            <option value="en-US">English</option>
            <option value="fr-FR">Français</option>
          </select>
        </label>
        <span className="flex items-center gap-2 text-sm" role="status" aria-live="polite">
          <span className={`h-2.5 w-2.5 rounded-full ${dot[phase]}`} /> {label[phase]}
        </span>
      </div>
      {interim && <p className="mt-2 text-sm italic text-muted-foreground">“{interim}”</p>}
      {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{voice === "female" ? "Female" : "Male"} AI voice · {useEleven ? "ElevenLabs" : "free browser voice"} · Your speech is converted to text by your browser.</p>
    </section>
  );
}
