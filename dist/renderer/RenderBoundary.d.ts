import React from "react";
export declare function describeError(err: any): string;
export declare const ErrorBox: React.FC<{
    children: React.ReactNode;
}>;
/**
 * Reports an error found while rendering, once per distinct message. It waits for an
 * effect because `onError` is often a state setter, and calling one during render loops.
 */
export declare function useReportError(error: unknown, onError?: (err: Error) => void): void;
interface RenderBoundaryProps {
    /** The part of the spec being rendered. The boundary retries when its content changes. */
    source: unknown;
    label: string;
    onError?: (err: Error) => void;
    children: React.ReactNode;
}
interface RenderBoundaryState {
    error: Error | null;
    failedOn: string | null;
}
/** Keeps a component that throws from unmounting the page around it. Client only: React has no boundary on the server. */
export declare class RenderBoundary extends React.Component<RenderBoundaryProps, RenderBoundaryState> {
    state: RenderBoundaryState;
    static getDerivedStateFromError(error: Error): Partial<RenderBoundaryState>;
    static getDerivedStateFromProps(props: RenderBoundaryProps, state: RenderBoundaryState): Partial<RenderBoundaryState> | null;
    componentDidCatch(error: Error): void;
    render(): React.ReactNode;
}
export {};
//# sourceMappingURL=RenderBoundary.d.ts.map