import { z } from "zod";

export const turnInputSchema = z.object({
  caseId: z.string().min(1),
  meter: z.number().min(0).max(100),
  history: z.array(z.object({ role: z.enum(["student", "ai"]), text: z.string().max(6000) })).max(100),
  message: z.string().trim().min(1).max(2000),
  language: z.enum(["en", "fr"]).default("en"),
});
const mistakeSchema = z.object({ quote: z.string().min(1), why: z.string().min(1), better: z.string().min(1) }).strict();
export const turnResultSchema = z.object({
  reply: z.string().min(1).max(6000),
  meter_delta: z.number().int().min(-20).max(20),
  reason: z.string().min(1),
  mistake: mistakeSchema.nullable(),
  vitals: z.object({
    hr: z.number().min(0).max(350),
    bp: z.string().regex(/^\d{1,3}\/\d{1,3}$/),
    spo2: z.number().min(0).max(100),
  }).strict().nullable(),
}).strict();
export type TurnInput = z.infer<typeof turnInputSchema>;
export type TurnResult = z.infer<typeof turnResultSchema>;
export type MistakeFeedback = z.infer<typeof mistakeSchema>;

// Unsupported numerical/length constraints are validated locally, not sent to Claude.
export const turnJsonSchema = {
  type: "object",
  properties: {
    reply: { type: "string", description: "Patient/scenario reply in 1-3 sentences." },
    meter_delta: { type: "integer", description: "Integer from -20 to 20." },
    reason: { type: "string" },
    mistake: { anyOf: [
      { type: "null" },
      { type: "object", properties: { quote: { type: "string" }, why: { type: "string" }, better: { type: "string" } }, required: ["quote", "why", "better"], additionalProperties: false },
    ] },
    vitals: { anyOf: [
      { type: "null" },
      { type: "object", properties: { hr: { type: "number" }, bp: { type: "string" }, spo2: { type: "number" } }, required: ["hr", "bp", "spo2"], additionalProperties: false },
    ] },
  },
  required: ["reply", "meter_delta", "reason", "mistake", "vitals"],
  additionalProperties: false,
};
