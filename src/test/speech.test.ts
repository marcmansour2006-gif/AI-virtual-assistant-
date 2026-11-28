import { afterEach, describe, expect, it, vi } from "vitest";
import { generatePatientSpeech, transcribeStudentSpeech } from "../lib/speech.server";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("Patient speech server", () => {
  it("does not call ElevenLabs when credentials are missing", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await generatePatientSpeech("Hello.", "female")).toHaveProperty("error");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["female", "male"] as const)("uses the configured %s voice and keeps the key server-side", async (voice) => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID_FEMALE", "female-id");
    vi.stubEnv("ELEVENLABS_VOICE_ID_MALE", "male-id");
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await generatePatientSpeech("Hello.", voice);
    expect(fetchMock.mock.calls[0]![0]).toContain(`/text-to-speech/${voice}-id?`);
    expect(fetchMock.mock.calls[0]![1].headers["xi-api-key"]).toBe("test-key");
    expect(result).toEqual({ audio: "data:audio/mpeg;base64,AQID" });
  });

  it("falls back to a default account voice of the right gender when the configured voice is refused", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID_MALE", "library-voice");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("not available for free users", { status: 402 }))
      .mockResolvedValueOnce(Response.json({ voices: [
        { voice_id: "f1", labels: { gender: "female" } },
        { voice_id: "m1", labels: { gender: "male", use_case: "narration" } },
        { voice_id: "m2", labels: { gender: "male", use_case: "conversational", age: "middle_aged" } },
      ] }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await generatePatientSpeech("Hello.", "male");
    expect(fetchMock.mock.calls[1]![0]).toContain("/v2/voices?voice_type=default");
    expect(fetchMock.mock.calls[2]![0]).toContain("/text-to-speech/m2?");
    expect(result).toEqual({ audio: "data:audio/mpeg;base64,AQID" });
  });

  it("does not expose upstream error details or credentials", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID_FEMALE", "female-id");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret provider details", { status: 403 })));
    const result = await generatePatientSpeech("Hello.", "female");
    expect(result).toHaveProperty("error");
    expect(JSON.stringify(result)).not.toContain("secret provider details");
    expect(JSON.stringify(result)).not.toContain("test-key");
  });

  it("transcribes speech with ElevenLabs, falling back to the older model name if the first is rejected", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("{}", { status: 422 }))
      .mockResolvedValueOnce(Response.json({ text: "Tell me about the  headaches. (coughs)" }));
    vi.stubGlobal("fetch", fetchMock);
    const audio = Buffer.from(new Uint8Array(2000)).toString("base64");
    const result = await transcribeStudentSpeech(audio, "audio/webm", "en");
    expect(fetchMock.mock.calls[0]![0]).toBe("https://api.elevenlabs.io/v1/speech-to-text");
    expect((fetchMock.mock.calls[0]![1].body as FormData).get("model_id")).toBe("scribe_v2");
    expect((fetchMock.mock.calls[1]![1].body as FormData).get("model_id")).toBe("scribe_v1");
    expect(result).toEqual({ text: "Tell me about the headaches." });
  });

  it("explains a blocked free plan without leaking the key", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID_FEMALE", "female-id");
    const blocked = () => Response.json({ detail: { status: "detected_unusual_activity", message: "Unusual activity detected. Free Tier usage disabled." } }, { status: 401 });
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => blocked()));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const result = await generatePatientSpeech("Hello.", "female");
    expect(JSON.stringify(result)).toContain("blocked free-plan use");
    expect(JSON.stringify(result)).not.toContain("test-key");
  });
});
