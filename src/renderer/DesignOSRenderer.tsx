import React from "react";
import type { AnyComponentMetadata, CatalogRegistry } from "../catalog/types.js";
import { defaultCatalog } from "../catalog/registry.js";
import type { UISpec } from "../engine/types.js";
import { LayoutContainer } from "./LayoutContainer.js";
import { RenderBoundary, ErrorBox, describeError, useReportError } from "./RenderBoundary.js";
import { AlertCircle } from "lucide-react";

export interface DesignOSRendererProps {
  spec: UISpec;
  catalog?: CatalogRegistry;
  className?: string;
  onError?: (err: Error) => void;
}

export const DesignOSRenderer: React.FC<DesignOSRendererProps> = (props) => (
  <RenderBoundary source={props.spec} catalog={props.catalog} label="spec" onError={props.onError}>
    <SpecView {...props} />
  </RenderBoundary>
);

const SpecView: React.FC<DesignOSRendererProps> = ({
  spec,
  catalog = defaultCatalog,
  className = "",
  onError,
}) => {
  // The spec often comes straight from a model, so its shape is checked and not assumed.
  const listed: unknown = spec?.components;
  const malformed = [
    listed != null && !Array.isArray(listed) && "spec.components must be an array",
    !isText(spec?.title) && "spec.title must be text",
    !isText(spec?.description) && "spec.description must be text",
  ].filter(Boolean);
  useReportError(malformed.length > 0 ? new Error(malformed.join("; ")) : null, "spec", onError);

  if (!Array.isArray(listed) || listed.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-zinc-400 text-xs">
        Chưa có cấu hình giao diện (Empty UI Spec).
      </div>
    );
  }

  const usedKeys = new Set(["metrics-grid-row"]);
  const items = listed.map((entry, index) => {
    const comp = asComponent(entry);
    // React leaves stale cards on screen when two siblings share a key.
    const id = typeof comp.id === "string" ? comp.id : `#${index}`;
    let key = id;
    for (let n = 1; usedKeys.has(key); n++) key = `${id}#${n}`;
    usedKeys.add(key);
    return {
      type: comp.type,
      node: (
        <RenderBoundary
          key={key}
          source={entry}
          catalog={catalog}
          label={typeName(comp.type)}
          onError={onError}
        >
          <CatalogItem comp={comp} catalog={catalog} onError={onError} />
        </RenderBoundary>
      ),
    };
  });

  // Group metrics in dashboard layout
  const isDashboard = spec.layout === "dashboard";
  const metrics = items.filter((item) => item.type === "metric_card");

  const renderedElements: React.ReactNode[] =
    isDashboard && metrics.length > 0
      ? [
          // Top 3-column metric grid, then the remaining charts, tables and alerts
          <div
            key="metrics-grid-row"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full"
          >
            {metrics.map((item) => item.node)}
          </div>,
          ...items.filter((item) => item.type !== "metric_card").map((item) => item.node),
        ]
      : items.map((item) => item.node);

  return (
    <div className={`w-full ${className}`}>
      <LayoutContainer
        layout={spec.layout}
        title={isText(spec.title) ? spec.title : undefined}
        description={isText(spec.description) ? spec.description : undefined}
      >
        {renderedElements}
      </LayoutContainer>
    </div>
  );
};

interface LooseComponent {
  id?: unknown;
  type: unknown;
  props?: unknown;
}

function asComponent(entry: unknown): LooseComponent {
  return typeof entry === "object" && entry !== null ? (entry as LooseComponent) : { type: entry };
}

/** React throws on an object used as text, and that would take every widget down with it. */
function isText(value: unknown): boolean {
  return value == null || typeof value === "string" || typeof value === "number";
}

function typeName(type: unknown): string {
  return typeof type === "string" ? type : JSON.stringify(type) ?? "undefined";
}

const CatalogItem: React.FC<{
  comp: LooseComponent;
  catalog: CatalogRegistry;
  onError?: (err: Error) => void;
}> = ({ comp, catalog, onError }) => {
  const type = comp.type;
  let meta: AnyComponentMetadata | undefined;
  if (typeof type === "string" && Object.hasOwn(catalog, type)) meta = catalog[type];

  let error: unknown = null;
  let validatedProps: Record<string, any> = {};
  if (!meta) {
    error = new Error(`Component type is not in the catalog: ${typeName(type)}`);
  } else {
    try {
      // defaultProps is sample content for the composer. Merging it here would show
      // invented figures wherever the spec leaves a field out.
      validatedProps = meta.schema.parse(comp.props ?? {});
    } catch (err) {
      error = err;
    }
  }
  useReportError(error, typeName(type), onError);

  if (!meta) {
    return (
      <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
        <span>Component không tồn tại trong Catalog: <strong>{typeName(type)}</strong></span>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorBox>
        Lỗi xác thực Zod Schema [{typeName(type)}]: {describeError(error)}
      </ErrorBox>
    );
  }

  const Component = meta.component;
  return <Component {...validatedProps} />;
};
