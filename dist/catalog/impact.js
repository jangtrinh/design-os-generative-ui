/** An action that does not state its impact counts as the most severe one. */
export const UNSTATED_IMPACT = "critical";
export function withImpact(action) {
    return { ...action, blastRadius: action.blastRadius ?? UNSTATED_IMPACT };
}
export function highestImpact(actions) {
    const levels = actions.map((action) => withImpact(action).blastRadius);
    return ["critical", "medium"].find((level) => levels.includes(level)) ?? "low";
}
//# sourceMappingURL=impact.js.map