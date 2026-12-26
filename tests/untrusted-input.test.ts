import "./offline.js";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { z } from "zod";
import { defaultCatalog } from "../src/catalog/registry.js";
import { DesignOSComposer } from "../src/engine/composer.js";
import { UISpecSchema } from "../src/engine/types.js";
import { DesignOSRenderer } from "../src/renderer/DesignOSRenderer.js";

const render = (spec: unknown, extra: Record<string, unknown> = {}) =>
  renderToString(React.createElement(DesignOSRenderer, { spec, ...extra } as any));

const stack = (...components: unknown[]) => ({ layout: "stack", components });

async function composeWithEngineAnswer(answers: unknown, onCall?: (url: string) => void) {
  const blocked = globalThis.fetch;
  globalThis.fetch = async (input) => {
    onCall?.(String(input));
    return new Response(JSON.stringify({ answers }), { status: 200 });
  };
  try {
    return await new DesignOSComposer().compose("abc");
  } finally {
    globalThis.fetch = blocked;
  }
}

test("a valid engine answer is used", async () => {
  const { spec, telemetry } = await composeWithEngineAnswer({
    primary_widget: { choice: "kanban_board", confidence: 0.9 },
    layout_topology: { choice: "stack" },
  });
  assert.equal(telemetry.engine, "laya-mlx");
  assert.deepEqual(spec.components.map((c) => c.type), ["kanban_board"]);
});

for (const choice of ["not_in_catalog", "constructor", "__proto__", 7, null]) {
  test(`an engine answer naming ${JSON.stringify(choice)} is refused`, async () => {
    const { spec, telemetry } = await composeWithEngineAnswer({
      primary_widget: { choice, confidence: 0.9 },
      layout_topology: { choice: "stack" },
    });
    assert.equal(telemetry.engine, "deterministic");
    assert.ok(UISpecSchema.safeParse(spec).success);
    assert.ok(spec.components.every((c) => Object.hasOwn(defaultCatalog, c.type)));
  });
}

test("an unknown layout from the engine never reaches the spec", async () => {
  const { spec } = await composeWithEngineAnswer({
    primary_widget: { choice: "kanban_board", confidence: 0.9 },
    layout_topology: { choice: "<img>" },
  });
  assert.equal(spec.layout, "stack");
});

test("a confidence that is not a number is refused", async () => {
  const { telemetry } = await composeWithEngineAnswer({
    primary_widget: { choice: "kanban_board", confidence: [0.9] },
  });
  assert.equal(telemetry.engine, "deterministic");
  assert.equal(typeof telemetry.confidence, "number");
});

test("malformed component lists do not throw", () => {
  assert.ok(render({ layout: "stack", components: { length: 1 } }).includes("Empty UI Spec"));
  assert.ok(render({ layout: "stack", components: "abc" }).includes("Empty UI Spec"));
  const html = render(stack(null, 5, { id: "ok", type: "metric_card", props: { title: "Còn đây", value: "1" } }));
  assert.ok(html.includes("Còn đây"));
});

test("names inherited from Object are not catalog entries", () => {
  assert.ok(render(stack({ id: "a", type: "constructor", props: {} })).includes("không tồn tại trong Catalog"));
});

test("an unknown component type is reported to onError", () => {
  const seen: string[] = [];
  render(stack({ id: "a", type: "nope", props: {} }), { onError: (e: Error) => seen.push(e.message) });
  assert.equal(seen.length, 1);
  assert.match(seen[0], /nope/);
});

test("a chart accepts a very long series and refuses infinite values", () => {
  const points = Array.from({ length: 200_000 }, (_, i) => ({ label: "x", value: i }));
  assert.ok(render(stack({ id: "a", type: "trend_chart", props: { title: "t", dataPoints: points } })).includes("<svg"));
  const overflow = JSON.parse('[{"label":"a","value":1e999},{"label":"b","value":1},{"label":"c","value":2}]');
  const html = render(stack({ id: "a", type: "trend_chart", props: { title: "t", dataPoints: overflow } }));
  assert.ok(!html.includes("NaN"));
  assert.ok(html.includes("Lỗi xác thực"));
});

test("a chart spanning the whole number range has no NaN", () => {
  const dataPoints = [{ label: "a", value: -1e308 }, { label: "b", value: 0 }, { label: "c", value: 1e308 }];
  const html = render(stack({ id: "a", type: "trend_chart", props: { title: "t", dataPoints } }));
  assert.ok(html.includes("<svg"));
  assert.ok(!html.includes("NaN"));
});

test("a non-text title does not break server rendering", () => {
  const html = render({ layout: "dashboard", title: { a: 1 }, description: [{}], components: [{ id: "a", type: "metric_card", props: { title: "Còn đây", value: "1" } }] });
  assert.ok(html.includes("Còn đây"));
});

test("markup inside any text field stays text", () => {
  const payloads = ['<img src=x onerror="alert(1)">', "<script>alert(1)</script>", '"><svg onload=alert(1)>', "<img src=x onerr"];
  const poison = (v: any, p: string): any =>
    typeof v === "string" ? p : Array.isArray(v) ? v.map((x) => poison(x, p))
      : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, poison(x, p)])) : v;
  for (const [id, meta] of Object.entries(defaultCatalog)) {
    for (const p of payloads) {
      const props = poison(structuredClone(meta.defaultProps), p);
      // Enums reject the payload: put those fields back so the component really renders.
      for (let parsed = meta.schema.safeParse(props); !parsed.success; parsed = meta.schema.safeParse(props)) {
        for (const issue of parsed.error.issues) {
          const parent = issue.path.slice(0, -1).reduce((o: any, k) => o[k], props);
          const source = issue.path.slice(0, -1).reduce((o: any, k) => o[k], meta.defaultProps as any);
          parent[issue.path.at(-1)!] = source[issue.path.at(-1)!];
        }
      }
      const html = render(stack({ id: "a", type: id, props: { ...props, dangerouslySetInnerHTML: { __html: p } } }));
      assert.ok(!html.includes(p), `${id} rendered raw markup: ${p}`);
      assert.ok(html.includes("&lt;"), `${id} did not render the payload as text`);
    }
  }
});
