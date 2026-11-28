import { afterEach, describe, expect, it, vi } from "vitest";
import { generatePatientTurn } from "../lib/sim.server";

const input = { caseId: "gp-fatigue", meter: 80, history: [], message: "Hello.", language: "en" as const };
const turn = { reply: "Hello.", meter_delta: 10, reason: "Introduced the visit.", mistake: null, vitals: null };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("Claude patient integration", () => {
  it("sends the selected model and validates the returned turn", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-secret");
    vi.stubEnv("ANTHROPIC_MODEL", "claude-sonnet-5-5");
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ content: [{ type: "text", text: JSON.stringify(turn) }], stop_reason: "end_turn" }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await generatePatientTurn(input)).toEqual(turn);
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(body.model).toBe("claude-sonnet-5-5");
    expect(body.output_config.format.type).toBe("json_schema");
    expect(body.system).toContain("Score ONLY against this answer key");
    expect(body.messages.at(-1).content).toBe(input.message);
  });

  it("rejects invalid scoring instead of changing the meter", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ content: [{ type: "text", text: JSON.stringify({ ...turn, meter_delta: 90 }) }] })));
    expect(await generatePatientTurn(input)).toHaveProperty("error");
  });

  it("does not expose authentication errors or secrets", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("test-secret upstream details", { status: 401 })));
    const result = await generatePatientTurn(input);
    expect(result).toHaveProperty("error");
    expect(JSON.stringify(result)).not.toContain("test-secret");
  });

  it("does not call the provider for an unknown case", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await generatePatientTurn({ ...input, caseId: "missing" })).toHaveProperty("error");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("Assistant feedback guarantee", () => {
  it("adds Assistant feedback when a turn moves the meter the wrong way without one", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-secret");
    const wrong = { reply: "Oh.", meter_delta: -10, reason: "Assumed diet before asking about blood loss.", mistake: null, vitals: null };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ content: [{ type: "text", text: JSON.stringify(wrong) }], stop_reason: "end_turn" })));
    const result = await generatePatientTurn(input);
    expect(result).toMatchObject({ mistake: { quote: "Hello.", why: "Assumed diet before asking about blood loss." } });
  });
});
