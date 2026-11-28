import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoiceConversation } from "../components/bedside/voice-conversation";

const { speechRequest } = vi.hoisted(() => ({ speechRequest: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => speechRequest }));
vi.mock("@/lib/speech.functions", () => ({ patientSpeech: vi.fn(), transcribeSpeech: vi.fn() }));

const synth = { getVoices: () => [], speak: vi.fn(), cancel: vi.fn(), pause: vi.fn(), resume: vi.fn() };
class FakeRecognition { lang = ""; continuous = false; interimResults = false; onresult = null; onerror = null; onend = null; start = vi.fn(); stop = vi.fn(); abort = vi.fn(); }

beforeEach(() => {
  vi.clearAllMocks();
  speechRequest.mockResolvedValue({ error: "Not configured." });
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
  vi.stubGlobal("SpeechSynthesisUtterance", class { text: string; constructor(t: string) { this.text = t; } });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const base = { onToggle: vi.fn(), pending: false, voice: "male" as const, onSend: vi.fn() };

describe("Voice conversation", () => {
  it("holds the patient's reply while the Assistant is open, then speaks it after Continue", async () => {
    const { rerender } = render(<VoiceConversation {...base} enabled reply="Is it bad?" replyKey="c:3" assistantOpen />);
    await new Promise((r) => setTimeout(r, 30));
    expect(speechRequest).not.toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();
    rerender(<VoiceConversation {...base} enabled reply="Is it bad?" replyKey="c:3" assistantOpen={false} />);
    await waitFor(() => expect(speechRequest).toHaveBeenCalledWith({ data: { text: "Is it bad?", voice: "male" } }));
    // ElevenLabs not configured → falls back to free browser speech.
    await waitFor(() => expect(synth.speak).toHaveBeenCalled());
  });

  it("does nothing while switched off", async () => {
    render(<VoiceConversation {...base} enabled={false} reply="Hello" replyKey="c:1" assistantOpen={false} />);
    await new Promise((r) => setTimeout(r, 30));
    expect(speechRequest).not.toHaveBeenCalled();
  });
});
