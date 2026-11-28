import { afterEach, describe, expect, it, vi } from "vitest";
import { generatePatientSpeech } from "../lib/speech.server";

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

  it("does not expose upstream error details or credentials", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID_FEMALE", "female-id");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret provider details", { status: 403 })));
    const result = await generatePatientSpeech("Hello.", "female");
    expect(result).toHaveProperty("error");
    expect(JSON.stringify(result)).not.toContain("secret provider details");
    expect(JSON.stringify(result)).not.toContain("test-key");
  });
});
