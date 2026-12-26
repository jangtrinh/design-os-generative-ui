import type { ComponentAction } from "./types.js";
type BlastRadius = ComponentAction["blastRadius"];
/** An action that does not state its impact counts as the most severe one. */
export declare const UNSTATED_IMPACT = "critical";
export declare function withImpact<T extends {
    blastRadius?: BlastRadius;
}>(action: T): T & {
    blastRadius: BlastRadius;
};
export declare function highestImpact(actions: {
    blastRadius?: BlastRadius;
}[]): BlastRadius;
export {};
//# sourceMappingURL=impact.d.ts.map