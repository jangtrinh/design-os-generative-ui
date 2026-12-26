import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { defaultCatalog } from "../catalog/registry.js";
import { LayoutContainer } from "./LayoutContainer.js";
import { RenderBoundary, ErrorBox, describeError, useReportError } from "./RenderBoundary.js";
import { AlertCircle } from "lucide-react";
export const DesignOSRenderer = (props) => (_jsx(RenderBoundary, { source: props.spec, catalog: props.catalog, label: "spec", onError: props.onError, children: _jsx(SpecView, { ...props }) }));
const SpecView = ({ spec, catalog = defaultCatalog, className = "", onError, }) => {
    // The spec often comes straight from a model, so its shape is checked and not assumed.
    const listed = spec?.components;
    const malformed = [
        listed != null && !Array.isArray(listed) && "spec.components must be an array",
        !isText(spec?.title) && "spec.title must be text",
        !isText(spec?.description) && "spec.description must be text",
    ].filter(Boolean);
    useReportError(malformed.length > 0 ? new Error(malformed.join("; ")) : null, "spec", onError);
    if (!Array.isArray(listed) || listed.length === 0) {
        return (_jsx("div", { className: "rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-zinc-400 text-xs", children: "Ch\u01B0a c\u00F3 c\u1EA5u h\u00ECnh giao di\u1EC7n (Empty UI Spec)." }));
    }
    const usedKeys = new Set(["metrics-grid-row"]);
    const items = listed.map((entry, index) => {
        const comp = asComponent(entry);
        // React leaves stale cards on screen when two siblings share a key.
        const id = typeof comp.id === "string" ? comp.id : `#${index}`;
        let key = id;
        for (let n = 1; usedKeys.has(key); n++)
            key = `${id}#${n}`;
        usedKeys.add(key);
        return {
            type: comp.type,
            node: (_jsx(RenderBoundary, { source: entry, catalog: catalog, label: typeName(comp.type), onError: onError, children: _jsx(CatalogItem, { comp: comp, catalog: catalog, onError: onError }) }, key)),
        };
    });
    // Group metrics in dashboard layout
    const isDashboard = spec.layout === "dashboard";
    const metrics = items.filter((item) => item.type === "metric_card");
    const renderedElements = isDashboard && metrics.length > 0
        ? [
            // Top 3-column metric grid, then the remaining charts, tables and alerts
            _jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full", children: metrics.map((item) => item.node) }, "metrics-grid-row"),
            ...items.filter((item) => item.type !== "metric_card").map((item) => item.node),
        ]
        : items.map((item) => item.node);
    return (_jsx("div", { className: `w-full ${className}`, children: _jsx(LayoutContainer, { layout: spec.layout, title: isText(spec.title) ? spec.title : undefined, description: isText(spec.description) ? spec.description : undefined, children: renderedElements }) }));
};
function asComponent(entry) {
    return typeof entry === "object" && entry !== null ? entry : { type: entry };
}
/** React throws on an object used as text, and that would take every widget down with it. */
function isText(value) {
    return value == null || typeof value === "string" || typeof value === "number";
}
function typeName(type) {
    return typeof type === "string" ? type : JSON.stringify(type) ?? "undefined";
}
const CatalogItem = ({ comp, catalog, onError }) => {
    const type = comp.type;
    let meta;
    if (typeof type === "string" && Object.hasOwn(catalog, type))
        meta = catalog[type];
    let error = null;
    let validatedProps = {};
    if (!meta) {
        error = new Error(`Component type is not in the catalog: ${typeName(type)}`);
    }
    else {
        try {
            // defaultProps is sample content for the composer. Merging it here would show
            // invented figures wherever the spec leaves a field out.
            validatedProps = meta.schema.parse(comp.props ?? {});
        }
        catch (err) {
            error = err;
        }
    }
    useReportError(error, typeName(type), onError);
    if (!meta) {
        return (_jsxs("div", { className: "rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2", children: [_jsx(AlertCircle, { className: "w-4 h-4 shrink-0 text-amber-600" }), _jsxs("span", { children: ["Component kh\u00F4ng t\u1ED3n t\u1EA1i trong Catalog: ", _jsx("strong", { children: typeName(type) })] })] }));
    }
    if (error) {
        return (_jsxs(ErrorBox, { children: ["L\u1ED7i x\u00E1c th\u1EF1c Zod Schema [", typeName(type), "]: ", describeError(error)] }));
    }
    const Component = meta.component;
    return _jsx(Component, { ...validatedProps });
};
//# sourceMappingURL=DesignOSRenderer.js.map