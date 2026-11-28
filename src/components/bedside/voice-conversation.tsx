import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, MicOff, Pause, Play } from "lucide-react";
import { patientSpeech, transcribeSpeech } from "@/lib/speech.functions";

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

function canRecord(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia
    && (typeof AudioContext !== "undefined");
}
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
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
  /** Increase this number when the student taps the mic: starts recording if idle, sends if recording. */
  finishSignal?: number;
  /** Conversation language, owned by the session page so the patient's replies use it too. */
  language?: "en" | "fr";
  onLanguageChange?: (language: "en" | "fr") => void;
}

/**
 * Hands-free conversation loop:
 * listen → send → (Assistant pauses the patient if there was a mistake) → patient speaks → listen again.
 * ElevenLabs is used when configured; otherwise it falls back to free browser speech. Text always remains visible.
 */
export function VoiceConversation({ enabled, onToggle, reply, replyKey, assistantOpen, pending, voice, onSend, compact, onPhaseChange, finishSignal, language, onLanguageChange }: VoiceConversationProps) {
  const [phase, setPhase] = useState<Phase>("off");
  const [interim, setInterim] = useState("");
  const [note, setNote] = useState("");
  const [ownLang, setOwnLang] = useState<Lang>("en-US");
  const lang: Lang = language ? (language === "fr" ? "fr-FR" : "en-US") : ownLang;
  const setLang = (next: Lang) => { setOwnLang(next); onLanguageChange?.(next === "fr-FR" ? "fr" : "en"); };
  const [useEleven, setUseEleven] = useState(true);
  /** "accurate" records the microphone and transcribes with ElevenLabs; "browser" uses the browser's own recognition. */
  const [engine, setEngine] = useState<"accurate" | "browser">(() => (canRecord() ? "accurate" : "browser"));
  const [level, setLevel] = useState(0);
  /** Off (default): the student decides when their turn ends. On: a pause in speech ends the turn. */
  const [autoEnd, setAutoEnd] = useState(false);
  const autoEndRef = useRef(false);
  useEffect(() => { autoEndRef.current = autoEnd; }, [autoEnd]);
  const carry = useRef(""); // browser mode: words heard so far in this turn, kept across recognition restarts
  /** Off (default): the student taps the mic to start speaking. On: the mic opens by itself after the patient speaks. */
  const [autoListen, setAutoListen] = useState(false);
  const autoListenRef = useRef(false);
  useEffect(() => { autoListenRef.current = autoListen; }, [autoListen]);
  const phaseRef = useRef<Phase>("off");
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  /** Called when it becomes the student's turn. */
  const readyRef = useRef<() => void>(() => undefined);
  const rec = useRef<Recognition | null>(null);
  const mic = useRef<{ stream: MediaStream; ctx: AudioContext; analyser: AnalyserNode } | null>(null);
  const capture = useRef<{ recorder: MediaRecorder; timer: number; finish: () => void } | null>(null);
  const transcribe = useServerFn(transcribeSpeech);
  const audio = useRef<HTMLAudioElement | null>(null);
  const played = useRef<string>("");
  const alive = useRef(false);
  const manualFinish = useRef<() => void>(() => undefined);
  const busy = useRef(false); // true while a recording is being transcribed
  const speak = useServerFn(patientSpeech);
  const supported = getRecognition() !== null || canRecord();
  useEffect(() => { onPhaseChange?.(phase); }, [phase, onPhaseChange]);

  const stopAudio = () => {
    audio.current?.pause();
    audio.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  const stopListening = () => {
    if (rec.current) { rec.current.onend = null; rec.current.abort(); rec.current = null; }
    if (capture.current) {
      const c = capture.current; capture.current = null;
      window.clearInterval(c.timer);
      c.recorder.ondataavailable = null; c.recorder.onstop = null;
      if (c.recorder.state !== "inactive") c.recorder.stop();
    }
    setInterim(""); setLevel(0);
  };
  const releaseMic = () => {
    mic.current?.stream.getTracks().forEach((t) => t.stop());
    void mic.current?.ctx.close().catch(() => undefined);
    mic.current = null;
  };

  /** Browser recognition: keeps listening through short pauses and sends after ~1.4 s of silence. */
  const listenBrowser = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor || !alive.current) return;
    stopListening();
    const r = new Ctor();
    r.lang = lang; r.continuous = true; r.interimResults = true;
    let sent = false; let finals = carry.current; let latest = carry.current; let timer = 0;
    if (latest) setInterim(latest.trim());
    const flush = () => {
      window.clearTimeout(timer);
      const text = latest.trim();
      if (sent) return;
      if (!text) { setNote("I didn't hear anything yet. Speak, then press the button."); return; }
      sent = true; carry.current = ""; rec.current = null; r.onend = null; r.stop();
      setNote(""); setInterim(""); setPhase("thinking"); onSend(text);
    };
    r.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i]![0].transcript;
        if (e.results[i]!.isFinal) finals += `${piece} `; else interimText += piece;
      }
      latest = `${finals}${interimText}`;
      setInterim(latest.trim());
      window.clearTimeout(timer);
      if (autoEndRef.current) timer = window.setTimeout(flush, 1400);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setNote("Microphone access was blocked. Allow the microphone in the browser, or type instead.");
        alive.current = false; onToggle(false);
      }
    };
    r.onend = () => {
      if (sent || !alive.current || rec.current !== r) return;
      // The browser stops recognising after a silence. Keep what was heard and carry on listening
      // until the student ends the turn (or, in automatic mode, send it).
      if (latest.trim() && autoEndRef.current) { flush(); return; }
      carry.current = latest ? `${latest.trim()} ` : "";
      setTimeout(() => alive.current && listenBrowser(), 200);
    };
    rec.current = r;
    manualFinish.current = flush;
    try { r.start(); setPhase("listening"); } catch { /* already started */ }
  }, [lang, onSend, onToggle]);

  /** Accurate mode: record the microphone, detect the end of speech, transcribe with ElevenLabs. */
  const listenAccurate = useCallback(async () => {
    if (!alive.current) return;
    stopListening();
    try {
      if (!mic.current) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return; }
        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(analyser);
        mic.current = { stream, ctx, analyser };
      }
    } catch {
      setNote("Microphone access was blocked. Allow the microphone in the browser, or type instead.");
      alive.current = false; onToggle(false); return;
    }
    const { stream, ctx, analyser } = mic.current;
    if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    const samples = new Uint8Array(analyser.fftSize);
    const started = Date.now();
    let floor = 0.012; let spoke = false; let voicedMs = 0; let lastVoice = 0; let done = false;

    const finish = () => { if (done) return; done = true; window.clearInterval(timer); if (recorder.state !== "inactive") recorder.stop(); };
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      if (capture.current?.recorder === recorder) capture.current = null;
      setLevel(0);
      if (!alive.current) return;
      if (!spoke) { void listenAccurate(); return; }
      setPhase("thinking"); setInterim("Transcribing what you said…");
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      busy.current = true;
      let result: { text?: string; error?: string };
      try {
        const audio64 = await blobToBase64(blob);
        result = await transcribe({ data: { audio: audio64, mime: blob.type, language: lang === "fr-FR" ? "fr" : "en" } });
      } catch { result = { error: "Transcription could not be reached." }; }
      busy.current = false;
      if (!alive.current) return;
      setInterim("");
      if (result.error) {
        // Keep the conversation going with the browser's recognition instead.
        if (!getRecognition()) { setNote(`${result.error} Please type instead.`); setPhase("idle"); return; }
        setNote(`${result.error} Using the browser's speech recognition instead.`);
        setEngine("browser");
        return;
      }
      const text = (result.text ?? "").trim();
      if (!text) { setNote("I didn't catch that. Please say it again."); readyRef.current(); return; }
      setNote(""); onSend(text);
    };
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) { const v = (samples[i]! - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / samples.length);
      const now = Date.now();
      // Learn the room's background noise for the first 400 ms, then keep tracking it slowly.
      if (now - started < 400) floor = Math.min(0.04, Math.max(floor, rms * 1.1)); else if (!spoke) floor = Math.min(0.04, floor * 0.97 + rms * 0.03);
      const threshold = Math.max(0.02, floor * 2.2);
      setLevel(Math.min(1, rms / 0.25));
      if (rms > threshold) { voicedMs += 80; lastVoice = now; if (voicedMs >= 240) spoke = true; }
      if (autoEndRef.current) {
        if (spoke && now - lastVoice > 1300) finish();           // a pause ends the turn
        else if (spoke && now - started > 45_000) finish();      // very long answer
        else if (!spoke && now - started > 20_000) finish();     // silence: start a fresh recording
      } else if (now - started > 120_000) { spoke = true; finish(); } // safety cap; otherwise the student ends the turn
    }, 80);
    capture.current = { recorder, timer, finish };
    manualFinish.current = () => { spoke = true; finish(); };
    recorder.start();
    setPhase("listening");
  }, [lang, onSend, onToggle, transcribe]);

  const listen = useCallback(() => {
    if (engine === "accurate" && canRecord()) void listenAccurate(); else listenBrowser();
  }, [engine, listenAccurate, listenBrowser]);

  /** It is the student's turn: open the mic straight away, or wait for them to tap it. */
  const ready = useCallback(() => {
    if (!alive.current) return;
    if (autoListenRef.current) { listen(); return; }
    stopListening();
    setPhase("idle");
  }, [listen]);
  useEffect(() => { readyRef.current = ready; }, [ready]);
  // The mic button: start recording when idle, send when recording.
  useEffect(() => {
    if (!finishSignal || !alive.current) return;
    if (phaseRef.current === "listening") manualFinish.current();
    else if (phaseRef.current === "idle") { setNote(""); listen(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishSignal]);

  const afterSpeech = useCallback(() => {
    audio.current = null;
    if (alive.current) ready();
  }, [ready]);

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
    carry.current = "";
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
    if (!enabled) { stopListening(); stopAudio(); releaseMic(); setPhase("off"); return; }
    played.current = ""; // the current reply (e.g. the opening line) is spoken first
    return () => { alive.current = false; stopListening(); stopAudio(); releaseMic(); };
  }, [enabled]);

  // Drive the loop from the conversation state.
  useEffect(() => {
    if (!enabled) return;
    if (pending) { stopListening(); setPhase("thinking"); return; }
    if (played.current === replyKey) return;
    if (assistantOpen) { stopListening(); stopAudio(); setPhase("paused"); return; }
    played.current = replyKey;
    if (reply) void play(reply); else ready();
  }, [enabled, pending, replyKey, assistantOpen, reply, play, ready]);

  // Engine switched (e.g. transcription unavailable): carry on listening with the new engine.
  useEffect(() => {
    if (enabled && !pending && !assistantOpen && engine === "browser" && phase === "thinking" && played.current === replyKey) { setNote((n) => `${n} Tap the mic and say it again.`.trim()); ready(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  // If a send fails, `pending` drops without a new reply: go back to listening.
  useEffect(() => {
    if (enabled && !pending && !busy.current && phase === "thinking" && played.current === replyKey) ready();
  }, [enabled, pending, phase, replyKey, ready]);

  const label: Record<Phase, string> = {
    off: "Voice conversation is off",
    idle: "Your turn: tap the mic to speak",
    listening: "Recording: speak, then tap to send",
    thinking: "Patient is thinking…",
    speaking: "Patient is speaking…",
    paused: "Paused: read the Assistant, then press Continue",
  };
  if (lang === "fr-FR") Object.assign(label, {
    off: "Conversation vocale désactivée", idle: "À vous : touchez le micro pour parler",
    listening: "Enregistrement : parlez, puis touchez pour envoyer", thinking: "Le patient réfléchit…",
    speaking: "Le patient parle…", paused: "En pause : lisez l'Assistant, puis continuez",
  });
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
      {enabled && phase === "listening" && (
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-primary transition-[width] duration-100" style={{ width: `${Math.round((engine === "accurate" ? level : interim ? 0.6 : 0.05) * 100)}%` }} /></div>
          <button type="button" onClick={() => manualFinish.current()} className="h-9 rounded-xl border px-3 text-sm font-semibold">Done speaking</button>
        </div>
      )}
      <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium">
        Listening
        <select value={engine} onChange={(e) => setEngine(e.target.value as "accurate" | "browser")} disabled={enabled} className="h-10 rounded-xl border bg-card px-2 text-sm">
          {canRecord() && <option value="accurate">Accurate (ElevenLabs)</option>}
          {getRecognition() && <option value="browser">Browser (free)</option>}
        </select>
      </label>
      {enabled && phase === "idle" && (
        <button type="button" onClick={() => { setNote(""); listen(); }} className="mt-3 h-9 rounded-xl border px-3 text-sm font-semibold">Tap to speak</button>
      )}
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={autoListen} onChange={(e) => setAutoListen(e.target.checked)} />
        Open the mic automatically after the patient speaks
      </label>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={autoEnd} onChange={(e) => setAutoEnd(e.target.checked)} />
        End my turn automatically when I pause
      </label>
      {interim && <p className="mt-2 text-sm italic text-muted-foreground">“{interim}”</p>}
      {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{voice === "female" ? "Female" : "Male"} AI voice · {useEleven ? "ElevenLabs" : "free browser voice"} · {engine === "accurate" ? "Your speech is transcribed by ElevenLabs." : "Your speech is converted to text by your browser."}</p>
    </section>
  );
}
