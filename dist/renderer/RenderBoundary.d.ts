import React from "react";
import type { CatalogRegistry } from "../catalog/types.js";
/** Never throws: it runs inside the boundary's own render, on whatever a component threw. */
export declare function describeError(err: any): string;
export declare const ErrorBox: React.FC<{
    children: React.ReactNode;
}>;
/**
 * Reports an error found while rendering, once per distinct message and scope. It waits for
 * an effect because `onError` is often a state setter, and calling one during render loops.
 */
export declare function useReportError(error: unknown, scope: string, onError?: (err: Error) => void): void;
interface RenderBoundaryProps {
    /** What is being rendered. The boundary tries again when either of these changes. */
    source: unknown;
    catalog?: CatalogRegistry;
    label: string;
    onError?: (err: Error) => void;
    children: React.ReactNode;
}
interface RenderBoundaryState {
    failed: boolean;
    error: unknown;
    source: unknown;
    catalog?: CatalogRegistry;
}
/** Keeps a component that throws from unmounting the page around it. Client only: React has no boundary on the server. */
export declare class RenderBoundary extends React.Component<RenderBoundaryProps, RenderBoundaryState> {
    state: RenderBoundaryState;
    private reported;
    static getDerivedStateFromError(error: unknown): Partial<RenderBoundaryState>;
    static getDerivedStateFromProps({ source, catalog }: RenderBoundaryProps, state: RenderBoundaryState): Partial<RenderBoundaryState> | null;
    componentDidMount(): void;
    componentDidUpdate(): void;
    /**
     * Once per component and message. A host that builds the spec inline retries on every render,
     * and reporting the same failure again would loop when onError is a state setter.
     */
    private report;
    render(): React.ReactNode;
}
export {};
//# sourceMappingURL=RenderBoundary.d.ts.map