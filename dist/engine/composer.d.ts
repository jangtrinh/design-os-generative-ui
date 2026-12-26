import type { CatalogRegistry } from "../catalog/types.js";
import type { ComposeOptions, ComposeResult } from "./types.js";
export declare class DesignOSComposer {
    private catalog;
    private laya;
    private jev;
    private cascadeThreshold;
    private localOnly;
    private options;
    constructor(options?: ComposeOptions, catalog?: CatalogRegistry);
    /**
     * Evaluates user prompt and rapidly composes a validated UI Spec via System 1 Cascade Router.
     */
    compose(prompt: string, options?: Partial<ComposeOptions>): Promise<ComposeResult>;
    /**
     * Checks an engine reply before it shapes the spec. Returns null when the widget is not
     * in the catalog or the confidence is unusable, so the next layer decides instead.
     */
    private acceptAnswers;
    private enrichSpec;
    private assembleSpec;
    private evaluateDeterministic;
}
//# sourceMappingURL=composer.d.ts.map