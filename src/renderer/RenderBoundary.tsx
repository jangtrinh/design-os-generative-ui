import React from "react";
import { AlertCircle } from "lucide-react";

export function describeError(err: any): string {
  // Checked by shape: a custom catalog may bring its own copy of zod.
  if (Array.isArray(err?.issues)) {
    return err.issues.map((i: any) => `${i.path.join(".") || "props"}: ${i.message}`).join("; ");
  }
  return err instanceof Error ? err.message : String(err);
}

export const ErrorBox: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
    <span>{children}</span>
  </div>
);

/**
 * Reports an error found while rendering, once per distinct message. It waits for an
 * effect because `onError` is often a state setter, and calling one during render loops.
 */
export function useReportError(error: unknown, onError?: (err: Error) => void): void {
  const message = error ? describeError(error) : null;
  // Effects never run on the server.
  if (error && typeof window === "undefined") onError?.(error as Error);
  React.useEffect(() => {
    if (error) onError?.(error as Error);
  }, [message]);
}

function fingerprint(source: unknown): string {
  try {
    return JSON.stringify(source) ?? "";
  } catch {
    return "";
  }
}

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
export class RenderBoundary extends React.Component<RenderBoundaryProps, RenderBoundaryState> {
  state: RenderBoundaryState = { error: null, failedOn: null };

  static getDerivedStateFromError(error: Error): Partial<RenderBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(
    props: RenderBoundaryProps,
    state: RenderBoundaryState
  ): Partial<RenderBoundaryState> | null {
    if (!state.error) return null;
    // Compared by content: a host that builds the spec inline passes a new object on every render.
    const current = fingerprint(props.source);
    if (state.failedOn === null) return { failedOn: current };
    return state.failedOn === current ? null : { error: null, failedOn: null };
  }

  componentDidCatch(error: Error): void {
    this.props.onError?.(error);
  }

  render(): React.ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <ErrorBox>
        Lỗi hiển thị [{this.props.label}]: {describeError(this.state.error)}
      </ErrorBox>
    );
  }
}
