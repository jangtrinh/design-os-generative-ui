import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from "react";
import { AlertCircle } from "lucide-react";
export function describeError(err) {
    // Checked by shape: a custom catalog may bring its own copy of zod.
    if (Array.isArray(err?.issues)) {
        return err.issues.map((i) => `${i.path.join(".") || "props"}: ${i.message}`).join("; ");
    }
    return err instanceof Error ? err.message : String(err);
}
export const ErrorBox = ({ children }) => (_jsxs("div", { className: "rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2", children: [_jsx(AlertCircle, { className: "w-4 h-4 shrink-0 text-rose-600" }), _jsx("span", { children: children })] }));
/**
 * Reports an error found while rendering, once per distinct message. It waits for an
 * effect because `onError` is often a state setter, and calling one during render loops.
 */
export function useReportError(error, onError) {
    const message = error ? describeError(error) : null;
    // Effects never run on the server.
    if (error && typeof window === "undefined")
        onError?.(error);
    React.useEffect(() => {
        if (error)
            onError?.(error);
    }, [message]);
}
function fingerprint(source) {
    try {
        return JSON.stringify(source) ?? "";
    }
    catch {
        return "";
    }
}
/** Keeps a component that throws from unmounting the page around it. Client only: React has no boundary on the server. */
export class RenderBoundary extends React.Component {
    state = { error: null, failedOn: null };
    static getDerivedStateFromError(error) {
        return { error };
    }
    static getDerivedStateFromProps(props, state) {
        if (!state.error)
            return null;
        // Compared by content: a host that builds the spec inline passes a new object on every render.
        const current = fingerprint(props.source);
        if (state.failedOn === null)
            return { failedOn: current };
        return state.failedOn === current ? null : { error: null, failedOn: null };
    }
    componentDidCatch(error) {
        this.props.onError?.(error);
    }
    render() {
        if (!this.state.error)
            return this.props.children;
        return (_jsxs(ErrorBox, { children: ["L\u1ED7i hi\u1EC3n th\u1ECB [", this.props.label, "]: ", describeError(this.state.error)] }));
    }
}
//# sourceMappingURL=RenderBoundary.js.map