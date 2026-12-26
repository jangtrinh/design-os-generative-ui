import type { ComponentAction } from "./types.js";

type BlastRadius = ComponentAction["blastRadius"];

/** An action that does not state its impact counts as the most severe one. */
export const UNSTATED_IMPACT = "critical";

export function withImpact<T extends { blastRadius?: BlastRadius }>(action: T): T & { blastRadius: BlastRadius } {
  return { ...action, blastRadius: action.blastRadius ?? UNSTATED_IMPACT };
}

export function highestImpact(actions: { blastRadius?: BlastRadius }[]): BlastRadius {
  const levels = actions.map((action) => withImpact(action).blastRadius);
  return (["critical", "medium"] as const).find((level) => levels.includes(level)) ?? "low";
}
