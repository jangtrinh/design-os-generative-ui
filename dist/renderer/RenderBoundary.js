import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from "react";
import { AlertCircle } from "lucide-react";
/** Never throws: it runs inside the boundary's own render, on whatever a component threw. */
export function describeError(err) {
    try {
        // Checked by shape: a custom catalog may bring its own copy of zod.
        if (Array.isArray(err?.issues)) {
            return err.issues.map((i) => `${i.path.join(".") || "props"}: ${i.message}`).join("; ");
        }
        return err instanceof Error ? err.message : String(err);
    }
    catch {
        return "unknown error";
    }
}
function asError(err) {
    return err instanceof Error ? err : new Error(describeError(err));
}
export const ErrorBox = ({ children }) => (_jsxs("div", { className: "rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2", children: [_jsx(AlertCircle, { className: "w-4 h-4 shrink-0 text-rose-600" }), _jsx("span", { children: children })] }));
/**
 * Reports an error found while rendering, once per distinct message and scope. It waits for
 * an effect because `onError` is often a state setter, and calling one during render loops.
 */
export function useReportError(error, scope, onError) {
    const message = error ? describeError(error) : null;
    // Effects never run on the server.
    if (error && typeof window === "undefined")
        onError?.(asError(error));
    React.useEffect(() => {
        if (error)
            onError?.(asError(error));
    }, [message, scope, !onError]);
}
/** Keeps a component that throws from unmounting the page around it. Client only: React has no boundary on the server. */
export class RenderBoundary extends React.Component {
    state = {
        failed: false,
        error: null,
        source: this.props.source,
        catalog: this.props.catalog,
    };
    reported = null;
    static getDerivedStateFromError(error) {
        return { failed: true, error };
    }
    static getDerivedStateFromProps({ source, catalog }, state) {
        if (source === state.source && catalog === state.catalog)
            return null;
        return { failed: false, error: null, source, catalog };
    }
    componentDidMount() {
        this.report();
    }
    componentDidUpdate() {
        this.report();
    }
    /**
     * Once per component and message. A host that builds the spec inline retries on every render,
     * and reporting the same failure again would loop when onError is a state setter.
     */
    report() {
        const { label, onError } = this.props;
        if (!this.state.failed) {
            this.reported = null;
            return;
        }
        const failure = `${label}: ${describeError(this.state.error)}`;
        if (!onError || failure === this.reported)
            return;
        this.reported = failure;
        onError(asError(this.state.error));
    }
    render() {
        if (!this.state.failed)
            return this.props.children;
        return (_jsxs(ErrorBox, { children: ["L\u1ED7i hi\u1EC3n th\u1ECB [", this.props.label, "]: ", describeError(this.state.error)] }));
    }
}
//# sourceMappingURL=RenderBoundary.js.map