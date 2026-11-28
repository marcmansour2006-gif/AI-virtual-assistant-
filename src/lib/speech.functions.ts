import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const patientSpeech = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    text: z.string().trim().min(1).max(1500),
    voice: z.enum(["female", "male"]),
  }).parse(data))
  .handler(async ({ data }) => {
    const { generatePatientSpeech } = await import("./speech.server");
    return generatePatientSpeech(data.text, data.voice);
  });

export const transcribeSpeech = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    audio: z.string().min(1).max(6_000_000),
    mime: z.string().max(80),
    language: z.enum(["en", "fr"]),
  }).parse(data))
  .handler(async ({ data }) => {
    const { transcribeStudentSpeech } = await import("./speech.server");
    return transcribeStudentSpeech(data.audio, data.mime, data.language);
  });
