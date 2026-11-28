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
