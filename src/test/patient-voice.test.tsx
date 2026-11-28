import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PatientVoice } from "../components/bedside/patient-voice";

const { speechRequest } = vi.hoisted(() => ({ speechRequest: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => speechRequest }));
vi.mock("@/lib/speech.functions", () => ({ patientSpeech: vi.fn(), transcribeSpeech: vi.fn() }));

const synth = {
  getVoices: () => [
    { name: "Microsoft Zira", voiceURI: "zira", lang: "en-US" },
    { name: "Microsoft David", voiceURI: "david", lang: "en-US" },
  ],
  speak: vi.fn(), cancel: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", class {
    text: string;
    constructor(text: string) { this.text = text; }
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Patient voice controls", () => {
  it("uses free browser speech without an API call and switches installed gender voices", () => {
    render(<PatientVoice text="Hello." />);
    fireEvent.click(screen.getByRole("button", { name: "Read reply" }));
    expect(synth.speak.mock.calls[0]![0].voice.name).toBe("Microsoft Zira");
    expect(speechRequest).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("combobox", { name: "Patient voice" }), { target: { value: "male" } });
    fireEvent.click(screen.getByRole("button", { name: "Read reply" }));
    expect(synth.speak.mock.calls[1]![0].voice.name).toBe("Microsoft David");
    expect(speechRequest).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Stop audio" }));
    expect(synth.cancel).toHaveBeenCalled();
  });

  it("shows an ElevenLabs failure without hiding the text or blocking free speech", async () => {
    speechRequest.mockResolvedValue({ error: "This voice requires billing." });
    render(<PatientVoice text="Hello." />);
    fireEvent.change(screen.getByLabelText("Audio source"), { target: { value: "elevenlabs" } });
    fireEvent.click(screen.getByRole("button", { name: "Read reply" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("requires billing"));
    expect(speechRequest).toHaveBeenCalledWith({ data: { text: "Hello.", voice: "female" } });
    fireEvent.change(screen.getByLabelText("Audio source"), { target: { value: "browser" } });
    fireEvent.click(screen.getByRole("button", { name: "Read reply" }));
    expect(synth.speak).toHaveBeenCalled();
  });
});
