import { Buffer } from "node:buffer";

export type PatientVoice = "female" | "male";

/** Default (premade) voices work on every ElevenLabs plan; Voice Library voices are not available through the API on the free plan. */
const picked: Partial<Record<PatientVoice, string>> = {};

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
    let response = id ? await requestSpeech(key, id, text) : undefined;
    // No voice ID, or the configured voice is refused (e.g. a Voice Library voice on the free plan):
    // fall back to one of the account's default voices of the right gender.
    if (!response || (!response.ok && response.status !== 429)) {
      const fallback = await pickDefaultVoice(key, voice);
      if (fallback && fallback !== id) response = await requestSpeech(key, fallback, text);
    }
    if (!response) return { error: `No ${voice} ElevenLabs voice is available. Add a default voice ID on the server. You can continue in text.` };
    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        return { error: "Audio access was denied. Check the server key permissions (Text to Speech + Voices read) and use a default voice." };
      if (response.status === 402)
        return { error: "This voice requires billing or additional credits. Choose a voice available on your ElevenLabs plan. Text still works." };
      if (response.status === 429)
        return { error: "Audio request limit reached. You can continue in text." };
      return { error: "Patient audio is temporarily unavailable. You can continue in text." };
    }
    if (!response.headers.get("content-type")?.startsWith("audio/"))
      return { error: "The voice service returned an unexpected response. Please try again." };
    const bytes = await response.arrayBuffer();
    if (!bytes.byteLength) return { error: "No audio was returned. Please try again." };
    return { audio: `data:audio/mpeg;base64,${Buffer.from(bytes).toString("base64")}` };
  } catch {
    return { error: "Patient audio could not load. You can continue in text." };
  }
}
