import { createServerFn } from "@tanstack/react-start";
import { turnInputSchema } from "./sim.schema";
export type { TurnResult, MistakeFeedback } from "./sim.schema";

export const takeTurn = createServerFn({ method: "POST" })
  .validator((data) => turnInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { generatePatientTurn } = await import("./sim.server");
    return generatePatientTurn(data);
  });
