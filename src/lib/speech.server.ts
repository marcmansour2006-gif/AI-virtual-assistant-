import { Buffer } from "node:buffer";

export type PatientVoice = "female" | "male";

/** Called only from a server function. Never return credentials or provider errors. */
export async function generatePatientSpeech(text: string, voice: PatientVoice) {
  const key = process.env["ELEVENLABS_API_KEY"]?.trim();
  const id = (voice === "female"
    ? process.env["ELEVENLABS_VOICE_ID_FEMALE"]
    : process.env["ELEVENLABS_VOICE_ID_MALE"])?.trim();
  if (!key) return { error: "Patient audio is not configured yet. You can continue in text." };
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id))
    return { error: `The ${voice} voice is not configured yet. You can continue in text.` };

  try {
    const response = await fetch(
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
    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        return { error: "Audio access was denied. Check the server key permissions and voice availability." };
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
