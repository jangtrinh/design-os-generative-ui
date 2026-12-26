import React from "react";
import { AlertCircle } from "lucide-react";
import type { CatalogRegistry } from "../catalog/types.js";

/** Never throws: it runs inside the boundary's own render, on whatever a component threw. */
export function describeError(err: any): string {
  try {
    // Checked by shape: a custom catalog may bring its own copy of zod.
    if (Array.isArray(err?.issues)) {
      return err.issues.map((i: any) => `${i.path.join(".") || "props"}: ${i.message}`).join("; ");
    }
    return err instanceof Error ? err.message : String(err);
  } catch {
    return "unknown error";
  }
}

function asError(err: unknown): Error {
  return err instanceof Error ? err : new Error(describeError(err));
}

export const ErrorBox: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
    <span>{children}</span>
  </div>
);

/**
 * Reports an error found while rendering, once per distinct message and scope. It waits for
 * an effect because `onError` is often a state setter, and calling one during render loops.
 */
export function useReportError(error: unknown, scope: string, onError?: (err: Error) => void): void {
  const message = error ? describeError(error) : null;
  // Effects never run on the server.
  if (error && typeof window === "undefined") onError?.(asError(error));
  React.useEffect(() => {
    if (error) onError?.(asError(error));
  }, [message, scope, !onError]);
}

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
export class RenderBoundary extends React.Component<RenderBoundaryProps, RenderBoundaryState> {
  state: RenderBoundaryState = {
    failed: false,
    error: null,
    source: this.props.source,
    catalog: this.props.catalog,
  };

  private reported: string | null = null;

  static getDerivedStateFromError(error: unknown): Partial<RenderBoundaryState> {
    return { failed: true, error };
  }

  static getDerivedStateFromProps(
    { source, catalog }: RenderBoundaryProps,
    state: RenderBoundaryState
  ): Partial<RenderBoundaryState> | null {
    if (source === state.source && catalog === state.catalog) return null;
    return { failed: false, error: null, source, catalog };
  }

  componentDidMount(): void {
    this.report();
  }

  componentDidUpdate(): void {
    this.report();
  }

  /**
   * Once per component and message. A host that builds the spec inline retries on every render,
   * and reporting the same failure again would loop when onError is a state setter.
   */
  private report(): void {
    const { label, onError } = this.props;
    if (!this.state.failed) {
      this.reported = null;
      return;
    }
    const failure = `${label}: ${describeError(this.state.error)}`;
    if (!onError || failure === this.reported) return;
    this.reported = failure;
    onError(asError(this.state.error));
  }

  render(): React.ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <ErrorBox>
        Lỗi hiển thị [{this.props.label}]: {describeError(this.state.error)}
      </ErrorBox>
    );
  }
}
