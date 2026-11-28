import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { patientSpeech } from "@/lib/speech.functions";

/** Voice changes audio only: the case, patient identity and scoring stay fixed. */
export function PatientVoice({ text, selectedVoice, onVoiceChange, hideVoiceSelector }: { text: string; selectedVoice?: "female" | "male"; onVoiceChange?: (voice: "female" | "male") => void; hideVoiceSelector?: boolean }) {
  const [localVoice, setLocalVoice] = useState<"female" | "male">("female");
  const voice = selectedVoice ?? localVoice;
  const setVoice = (value: "female" | "male") => { setLocalVoice(value); onVoiceChange?.(value); };
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState<string>();
  const [provider, setProvider] = useState<"browser" | "elevenlabs">("browser");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [browserVoice, setBrowserVoice] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [voiceName, setVoiceName] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const generation = useRef(0);
  const cache = useRef(new Map<string, string>());
  const speak = useServerFn(patientSpeech);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const update = () => setVoices(window.speechSynthesis.getVoices());
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", update);
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    generation.current += 1;
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSource(undefined);
    setLoading(false);
    setError("");
    setSpeaking(false);
    setVoiceName("");
    return () => {
      generation.current += 1;
      audio.current?.pause();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [text, voice, provider, browserVoice]);

  const readBrowser = () => {
    if (!("speechSynthesis" in window)) {
      setError("Browser speech is not available on this device. Text is still available.");
      return;
    }
    const synthesis = window.speechSynthesis;
    synthesis.cancel();
    const available = synthesis.getVoices();
    // Web Speech exposes no gender field. Use familiar installed voice names as
    // hints, with an explicit override and a visible system-default fallback.
    const names = voice === "female"
      ? /\b(zira|aria|jenny|sara|susan|hazel|samantha|victoria|karen|moira|tessa|ava|allison|sonia|libby|sophie|eloise)\b/i
      : /\b(david|mark|guy|ryan|george|daniel|alex|fred|thomas|liam|oliver|andrew|brian|christopher|james)\b/i;
    const selected = available.find((v) => v.voiceURI === browserVoice)
      ?? available.find((v) => v.lang.startsWith("en") && names.test(v.name))
      ?? available.find((v) => names.test(v.name));
    const utterance = new SpeechSynthesisUtterance(text);
    if (selected) { utterance.voice = selected; utterance.lang = selected.lang; }
    else utterance.lang = "en-US";
    setVoiceName(selected?.name ?? "System default (selected gender may not be available)");
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = (event) => {
      setSpeaking(false);
      if (event.error !== "interrupted" && event.error !== "canceled")
        setError("Browser audio could not play. Try another installed voice.");
    };
    setError("");
    setSpeaking(true);
    synthesis.speak(utterance);
  };

  const read = async () => {
    if (!text || loading) return;
    if (provider === "browser") { readBrowser(); return; }
    const request = ++generation.current;
    const cacheKey = `${voice}:${text}`;
    setLoading(true);
    setError("");
    try {
      let result = cache.current.get(cacheKey);
      if (!result) {
        const response = await speak({ data: { text, voice } });
        if (request !== generation.current) return;
        if ("error" in response) { setError(response.error ?? "Audio unavailable."); return; }
        result = response.audio;
        // Keep just a few replies in memory. Replays do not make another API call.
        if (cache.current.size >= 6) cache.current.delete(cache.current.keys().next().value!);
        cache.current.set(cacheKey, result);
      }
      if (request !== generation.current) return;
      if (source === result && audio.current) {
        audio.current.currentTime = 0;
        await audio.current.play().catch(() => setError("Press Play below to hear the reply."));
      }
      setSource(result);
    } catch {
      if (request === generation.current) setError("Audio could not load. Please try again.");
    } finally {
      if (request === generation.current) setLoading(false);
    }
  };

  return (
    <section aria-label="Patient voice" className="rounded-2xl border bg-card p-3">
      <div className="flex flex-wrap items-center gap-3">
        {!hideVoiceSelector && <label className="flex items-center gap-2 text-sm font-medium">
          Patient voice
          <select value={voice} onChange={(e) => { setVoice(e.target.value as "female" | "male"); setBrowserVoice(""); }}
            className="h-10 rounded-xl border bg-card px-3 text-base">
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>}
        <label className="flex items-center gap-2 text-sm font-medium">
          Audio source
          <select value={provider} onChange={(e) => setProvider(e.target.value as "browser" | "elevenlabs")}
            className="h-10 rounded-xl border bg-card px-3 text-base">
            <option value="browser">Browser — free</option>
            <option value="elevenlabs">ElevenLabs</option>
          </select>
        </label>
        <button type="button" onClick={read} disabled={loading || !text || text.length > 1500}
          className="h-10 rounded-xl border px-3 text-sm font-semibold transition hover:bg-secondary disabled:opacity-50">
          {loading ? "Preparing audio…" : source ? "Replay reply" : "Read reply"}
        </button>
        {speaking && <button type="button" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); }}
          className="h-10 rounded-xl border px-3 text-sm font-semibold">Stop audio</button>}
        <span className="text-sm text-muted-foreground">AI-generated voice</span>
      </div>
      {provider === "browser" && voices.length > 0 && <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        Installed voice
        <select value={browserVoice} onChange={(e) => setBrowserVoice(e.target.value)}
          className="h-10 min-w-0 max-w-full rounded-xl border bg-card px-2 text-sm">
          <option value="">Automatic for selected voice</option>
          {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
        </select>
      </label>}
      {provider === "browser" && <p className="mt-2 text-sm text-muted-foreground">
        {voiceName ? `Using: ${voiceName}.` : "Uses your device’s voices; quality and male/female availability vary."}
      </p>}
      {source && <audio key={source} ref={audio} src={source} controls autoPlay
        className="mt-3 h-10 w-full" aria-label="Spoken patient reply" />}
      {error && <p role="status" className="mt-2 text-sm text-muted-foreground">{error}</p>}
      {text.length > 1500 && <p className="mt-2 text-sm text-muted-foreground">This reply is too long for audio. Please read the text.</p>}
    </section>
  );
}
