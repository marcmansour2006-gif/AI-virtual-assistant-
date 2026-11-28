import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCase } from "./cases";

const inputSchema = z.object({
  caseId: z.string(),
  meter: z.number(),
  history: z.array(z.object({ role: z.enum(["student", "ai"]), text: z.string() })),
  message: z.string().min(1).max(2000),
});

export interface TurnResult {
  reply: string;
  meter_delta: number;
  reason: string;
  mistake: string | null;
  vitals: { hr: number; bp: string; spo2: number } | null;
}

export const takeTurn = createServerFn({ method: "POST" })
  .inputValidator((d) => inputSchema.parse(d))
  .handler(async ({ data }): Promise<TurnResult | { error: string }> => {
    const c = getCase(data.caseId);
    if (!c) return { error: "Case not found" };
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");

    const good = c.direction === "higher_is_better" ? "positive" : "negative";
    const bad = c.direction === "higher_is_better" ? "negative" : "positive";
    let role = `You play the patient: ${c.persona}. Stay in character, reply in 1-3 sentences.`;
    if (c.discipline === "ER")
      role = `You run an emergency scenario. ${c.persona}. Reply as "Nurse Sam:" reporting what happens and new findings after the student's action (1-3 sentences). The student types actions. Every turn return updated "vitals" {hr, bp, spo2} that realistically follow the actions taken. Correct actions in priority order improve vitals; wrong, dangerous or out-of-order actions worsen them.`;
    if (c.discipline === "Nutrition")
      role = `You play the client: ${c.persona}. Only reveal facts when asked. The student first asks questions, then proposes a plan. Reply in 1-3 sentences. Return "vitals": null.`;

    const instructions = `${role}
Meter: "${c.meter_name}", currently ${data.meter} (0-100), goal ${c.goal_value}, ${c.direction.replace(/_/g, " ")}.
EXPECTED ACTIONS (priority order):
${c.expected_actions.map((a, i) => `${i + 1}. ${a}`).join("\n")}
MISTAKES:
${c.mistakes.map((m) => `- ${m}`).join("\n")}
SCORING RULES: Score the student's latest message ONLY against the expected actions and mistakes above. Never use your own medical opinion. Doing the next expected action (or one in correct order) -> meter_delta ${good} 5 to 15. Neutral -> 0. A listed mistake or an out-of-order action -> meter_delta ${bad} 5 to 20, and set "mistake" to a short teaching note naming what was expected. Otherwise "mistake" is null. "reason" is one short sentence explaining the score.${c.discipline === "ER" ? "" : ' "vitals" must be null.'}`;

    const input = [
      ...data.history.map((m) => ({
        role: m.role === "student" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      })),
      { role: "user" as const, content: data.message },
    ];

    const vitalsSchema = {
      type: "object",
      properties: { hr: { type: "number" }, bp: { type: "string" }, spo2: { type: "number" } },
      required: ["hr", "bp", "spo2"],
      additionalProperties: false,
    };

    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions,
        input,
        text: {
          format: {
            type: "json_schema",
            name: "turn",
            strict: true,
            schema: {
              type: "object",
              properties: {
                reply: { type: "string" },
                meter_delta: { type: "number" },
                reason: { type: "string" },
                mistake: { type: ["string", "null"] },
                vitals: { anyOf: [{ type: "null" }, vitalsSchema] },
              },
              required: ["reply", "meter_delta", "reason", "mistake", "vitals"],
              additionalProperties: false,
            },
          },
        },
      });
      let text = "";
      for (const item of res.output ?? []) {
        if (item.type === "message") {
          for (const part of item.content) if (part.type === "output_text") text += part.text;
        }
      }
      const parsed = JSON.parse(text) as TurnResult;
      if (c.discipline !== "ER") parsed.vitals = null;
      return parsed;
    } catch (e) {
      console.error("takeTurn failed", e);
      if (e instanceof GatewayError && e.httpStatus === 402) return { error: "AI credits have run out." };
      if (e instanceof GatewayError && e.httpStatus === 429) return { error: "Too many requests, try again in a moment." };
      return { error: "The AI couldn't respond. Please try again." };
    }
  });
