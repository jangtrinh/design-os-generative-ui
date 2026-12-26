import "./offline.js";
import { dom } from "./dom.js";
import assert from "node:assert/strict";
import test, { afterEach, beforeEach } from "node:test";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { defaultCatalog } from "../src/catalog/registry.js";
import { DesignOSRenderer } from "../src/renderer/DesignOSRenderer.js";

const h = React.createElement;
const container = dom.window.document.getElementById("root")!;

let root: Root;
const quiet = { onCaughtError() {}, onRecoverableError() {} };
const realError = console.error;
beforeEach(() => {
  root = createRoot(container, quiet);
  console.error = () => {};
});
afterEach(async () => {
  await act(async () => root.unmount());
  console.error = realError;
});

const card = (id: string, title: string) => ({ id, type: "metric_card", props: { title, value: "1" } });
const stack = (...components: unknown[]) => ({ layout: "stack", components }) as any;
const text = () => container.textContent ?? "";
const show = (node: React.ReactNode) => act(async () => root.render(node));

const boomCatalog = {
  ...defaultCatalog,
  boom: { ...defaultCatalog.metric_card, component: () => { throw new Error("boom"); } },
} as any;

test("onError can be a state setter without looping", async () => {
  let renders = 0;
  function Host() {
    const [error, setError] = React.useState<Error | null>(null);
    if (++renders > 50) throw new Error("runaway render loop");
    return h("div", null, error ? "host saw the error" : "waiting",
      h(DesignOSRenderer, { spec: stack({ id: "a", type: "metric_card", props: { trend: "bad" } }), onError: setError }));
  }
  await show(h(Host));
  assert.match(text(), /host saw the error/);
  assert.ok(renders < 5, `rendered ${renders} times`);
});

test("a component that throws leaves its neighbours and the host page alone", async () => {
  const seen: string[] = [];
  await show(h("div", null, h("p", null, "host page"),
    h(DesignOSRenderer, { catalog: boomCatalog, spec: stack(card("a", "neighbour"), { id: "b", type: "boom", props: { title: "t", value: "1" } }), onError: (e) => seen.push(e.message) })));
  assert.match(text(), /host page/);
  assert.match(text(), /neighbour/);
  assert.deepEqual(seen, ["boom"]);
});

test("a throwing component with a state setter as onError does not loop either", async () => {
  let renders = 0;
  function Host() {
    const [error, setError] = React.useState<Error | null>(null);
    if (++renders > 50) throw new Error("runaway render loop");
    return h("div", null, `host:${error?.message ?? "-"}`,
      h(DesignOSRenderer, { catalog: boomCatalog, spec: stack({ id: "b", type: "boom", props: { title: "t", value: "1" } }), onError: setError }));
  }
  await show(h(Host));
  assert.match(text(), /host:boom/);
  assert.ok(renders < 6, `rendered ${renders} times`);
});

test("plain JSON cannot take the host page down", async () => {
  const specs = [
    stack({ id: "a", type: "data_table", props: { title: "t", columns: [{ key: "k", label: "K" }], rows: [{ k: { toString: 1 } }] } }),
    { layout: "dashboard", title: { a: 1 }, components: [card("a", "x")] },
    stack({ id: { toString: 1 }, type: { toString: 1 }, props: {} }),
  ];
  for (const spec of specs) {
    await show(h("div", null, "host page", h(DesignOSRenderer, { spec: JSON.parse(JSON.stringify(spec)) })));
    assert.match(text(), /host page/);
  }
});

test("a corrected spec replaces the error box", async () => {
  await show(h(DesignOSRenderer, { catalog: boomCatalog, spec: stack({ id: "a", type: "boom", props: { title: "t", value: "1" } }) }));
  assert.match(text(), /boom/);
  await show(h(DesignOSRenderer, { catalog: boomCatalog, spec: stack(card("a", "fixed")) }));
  assert.match(text(), /fixed/);
  assert.doesNotMatch(text(), /boom/);
});

test("a repaired catalog replaces the error box", async () => {
  const spec = stack({ id: "a", type: "boom", props: { title: "repaired", value: "1" } });
  await show(h(DesignOSRenderer, { catalog: boomCatalog, spec }));
  assert.match(text(), /Lỗi hiển thị/);
  await show(h(DesignOSRenderer, { catalog: { ...defaultCatalog, boom: defaultCatalog.metric_card }, spec }));
  assert.match(text(), /repaired/);
});

test("odd thrown values are contained and described", async () => {
  const oddities = [null, undefined, "", 0, { issues: ["bad"] }, { toString: 1 }, Object.create(null)];
  for (const thrown of oddities) {
    const catalog = { boom: { ...defaultCatalog.metric_card, component: () => { throw thrown; } } } as any;
    const seen: unknown[] = [];
    await show(null); // a repeat of the same message in one mount is reported once
    await show(h("div", null, "host page",
      h(DesignOSRenderer, { catalog, spec: stack({ id: "a", type: "boom", props: { title: "t", value: "1" } }), onError: (e) => seen.push(e) })));
    assert.match(text(), /host page.*Lỗi hiển thị/);
    assert.equal(seen.length, 1);
    assert.ok(seen[0] instanceof Error);
  }
});

test("a non-text title is dropped and reported, and the widgets stay", async () => {
  const seen: string[] = [];
  const spec = { layout: "dashboard", title: { a: 1 }, components: [card("a", "still here")] } as any;
  await show(h(DesignOSRenderer, { spec, onError: (e) => seen.push(e.message) }));
  assert.match(text(), /still here/);
  assert.equal(seen.length, 1);
  assert.match(seen[0], /title/);
});

test("a handler added later, and a different component with the same message, are both reported", async () => {
  const seen: string[] = [];
  const onError = (e: Error) => seen.push(e.message);
  const same = { a: defaultCatalog.metric_card, b: defaultCatalog.metric_card } as any;
  await show(h(DesignOSRenderer, { catalog: same, spec: stack({ id: "x", type: "a", props: {} }) }));
  await show(h(DesignOSRenderer, { catalog: same, spec: stack({ id: "x", type: "a", props: {} }), onError }));
  assert.equal(seen.length, 1);
  await show(h(DesignOSRenderer, { catalog: same, spec: stack({ id: "x", type: "b", props: {} }), onError }));
  assert.equal(seen.length, 2);
});

test("a component that throws is reported to a late handler, and again when its type changes", async () => {
  const catalog = { a: boomCatalog.boom, b: boomCatalog.boom } as any;
  const spec = (type: string) => stack({ id: "x", type, props: { title: "t", value: "1" } });
  const seen: string[] = [];
  const onError = (e: Error) => seen.push(e.message);
  const first = spec("a");
  await show(h(DesignOSRenderer, { catalog, spec: first }));
  await show(h(DesignOSRenderer, { catalog, spec: first, onError }));
  assert.deepEqual(seen, ["boom"], "same spec, handler added");
  await show(h(DesignOSRenderer, { catalog, spec: spec("a"), onError }));
  assert.deepEqual(seen, ["boom"], "same failure again");
  await show(h(DesignOSRenderer, { catalog, spec: spec("b"), onError }));
  assert.deepEqual(seen, ["boom", "boom"], "another component");
});

test("components that share an id are all shown, and leave nothing behind", async () => {
  await show(h(DesignOSRenderer, { spec: stack(card("m", "one"), card("m", "two"), card("m", "three")) }));
  assert.match(text(), /one.*two.*three/);
  await show(h(DesignOSRenderer, { spec: stack(card("z", "four"), card("m", "five")) }));
  assert.doesNotMatch(text(), /one|two|three/);
  assert.match(text(), /four.*five/);
});

test("a made-up key never collides with a real id", async () => {
  await show(h(DesignOSRenderer, { spec: stack(card("m", "one"), card("m", "two"), card("m#1", "three")) }));
  await show(h(DesignOSRenderer, { spec: stack(card("z", "four")) }));
  assert.doesNotMatch(text(), /one|two|three/);
});

test("typed text and focus survive a spec update", async () => {
  const table = (n: number) => stack({ id: "t", type: "data_table", props: { title: "t", columns: [{ key: "k", label: "K" }], rows: Array.from({ length: n }, (_, i) => ({ k: `row${i}` })) } });
  await show(h(DesignOSRenderer, { spec: table(2) }));
  const input = container.querySelector("input")!;
  input.focus();
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!.call(input, "row1");
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await show(h(DesignOSRenderer, { spec: table(20) }));
  assert.equal(container.querySelector("input"), input);
  assert.equal(input.value, "row1");
  assert.equal(dom.window.document.activeElement, input);
});
