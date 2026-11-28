import { Buffer } from "node:buffer";

export type PatientVoice = "female" | "male";

/** Default (premade) voices work on every ElevenLabs plan; Voice Library voices are not available through the API on the free plan. */
const picked: Partial<Record<PatientVoice, string>> = {};
const refused = new Set<string>();

async function pickDefaultVoice(key: string, voice: PatientVoice): Promise<string | undefined> {
  if (picked[voice]) return picked[voice];
  try {
    const response = await fetch("https://api.elevenlabs.io/v2/voices?voice_type=default&page_size=100", {
      headers: { "xi-api-key": key },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return undefined;
    const body = (await response.json()) as { voices?: { voice_id?: string; labels?: Record<string, string> | null }[] };
    const match = (body.voices ?? []).filter((v) => v.voice_id && /^[a-zA-Z0-9_-]+$/.test(v.voice_id) && v.labels?.["gender"]?.toLowerCase() === voice);
    // Prefer a conversational, middle-aged voice when the labels say so: it suits a patient best.
    const best = match.find((v) => /conversational/i.test(v.labels?.["use_case"] ?? "") && /middle/i.test(v.labels?.["age"] ?? ""))
      ?? match.find((v) => /conversational/i.test(v.labels?.["use_case"] ?? ""))
      ?? match[0];
    if (best?.voice_id) picked[voice] = best.voice_id;
    return picked[voice];
  } catch {
    return undefined;
  }
}

/** Logs the provider's reason on the server (never the key) and returns a safe, specific message for the screen. */
async function explainFailure(response: Response, what: string): Promise<string> {
  let code = "";
  try {
    const body = (await response.json()) as { detail?: { status?: string; message?: string } | string };
    code = typeof body.detail === "string" ? body.detail : `${body.detail?.status ?? ""} ${body.detail?.message ?? ""}`;
  } catch { /* not JSON */ }
  console.warn(`[ElevenLabs] ${what} failed`, { status: response.status, reason: code.slice(0, 300) });
  if (/unusual_activity/i.test(code)) return `${what}: ElevenLabs has blocked free-plan use from this network (common with VPNs, proxies or shared Wi-Fi). Turn off the VPN, try a phone hotspot, or use a paid plan.`;
  if (/quota|credit/i.test(code)) return `${what}: your ElevenLabs credits are used up for this month.`;
  if (/missing_permissions|permission/i.test(code)) return `${what}: the ElevenLabs key is missing a permission. Enable Text to Speech, Speech to Text and Voices (read) on the key.`;
  if (/free_users|not available for free|library/i.test(code)) return `${what}: this voice is not available on the free plan. Use a default voice.`;
  if (/voice_not_found/i.test(code)) return `${what}: the configured voice ID was not found on this ElevenLabs account.`;
  if (response.status === 401) return `${what}: ElevenLabs rejected the API key. Check ELEVENLABS_API_KEY in .env.local and restart the server.`;
  if (response.status === 403) return `${what}: access was denied. Check the key's permissions.`;
  if (response.status === 402) return `${what}: this needs a paid ElevenLabs plan or more credits.`;
  if (response.status === 429) return `${what}: too many requests. Wait a moment and try again.`;
  return `${what} is temporarily unavailable (ElevenLabs error ${response.status}).`;
}

/** Speech to text with ElevenLabs Scribe. Called only from a server function. */
export async function transcribeStudentSpeech(audioBase64: string, mime: string, language: "en" | "fr") {
  const key = process.env["ELEVENLABS_API_KEY"]?.trim();
  if (!key) return { error: "Accurate transcription is not configured (no ElevenLabs key)." };
  try {
    const bytes = Buffer.from(audioBase64, "base64");
    if (bytes.byteLength < 800) return { text: "" };
    const models = [process.env["ELEVENLABS_STT_MODEL"]?.trim() || "scribe_v2", "scribe_v1"];
    let response: Response | undefined;
    for (const model of models) {
      const form = new FormData();
      form.append("model_id", model);
      form.append("language_code", language);
      form.append("tag_audio_events", "false");
      form.append("file", new Blob([bytes], { type: mime || "audio/webm" }), mime.includes("mp4") ? "speech.mp4" : "speech.webm");
      response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
        method: "POST", headers: { "xi-api-key": key }, body: form, signal: AbortSignal.timeout(30_000),
      });
      // An unknown model name is a validation error: try the next model. Anything else is final.
      if (response.ok || (response.status !== 400 && response.status !== 422)) break;
    }
    if (!response) return { error: "Transcription could not start." };
    if (!response.ok) return { error: await explainFailure(response, "Transcription") };
    const body = (await response.json()) as { text?: string };
    return { text: (body.text ?? "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim() };
  } catch {
    return { error: "Transcription could not be reached. Check the internet connection." };
  }
}

function requestSpeech(key: string, id: string, text: string) {
  return fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(id)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text,
        model_id: process.env["ELEVENLABS_MODEL"]?.trim() || "eleven_multilingual_v2",
      }),
      signal: AbortSignal.timeout(30_000),
    },
  );
}

/** Called only from a server function. Never return credentials or provider errors. */
export async function generatePatientSpeech(text: string, voice: PatientVoice) {
  const key = process.env["ELEVENLABS_API_KEY"]?.trim();
  const configured = (voice === "female"
    ? process.env["ELEVENLABS_VOICE_ID_FEMALE"]
    : process.env["ELEVENLABS_VOICE_ID_MALE"])?.trim();
  if (!key) return { error: "Patient audio is not configured yet. You can continue in text." };
  const id = configured && /^[a-zA-Z0-9_-]+$/.test(configured) ? configured : undefined;

  try {
    // A configured voice that was already refused once is skipped, so later replies don't wait on it again.
    let response = id && !refused.has(id) ? await requestSpeech(key, id, text) : undefined;
    // No voice ID, or the configured voice is refused (e.g. a Voice Library voice on the free plan):
    // fall back to one of the account's default voices of the right gender.
    if (!response || (!response.ok && response.status !== 429)) {
      const fallback = await pickDefaultVoice(key, voice);
      if (fallback && fallback !== id) {
        response = await requestSpeech(key, fallback, text);
        // The default voice works where the configured one did not: stop trying the configured one.
        if (id && response.ok) refused.add(id);
      }
    }
    if (!response) return { error: `No ${voice} ElevenLabs voice is available. Add a default voice ID on the server. You can continue in text.` };
    if (!response.ok) return { error: await explainFailure(response, "Patient audio") };
    if (!response.headers.get("content-type")?.startsWith("audio/"))
      return { error: "The voice service returned an unexpected response. Please try again." };
    const bytes = await response.arrayBuffer();
    if (!bytes.byteLength) return { error: "No audio was returned. Please try again." };
    return { audio: `data:audio/mpeg;base64,${Buffer.from(bytes).toString("base64")}` };
  } catch {
    return { error: "Patient audio could not load. You can continue in text." };
  }
}
