import "./offline.js";
import { dom } from "./dom.js";
import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { swarmDefaultProps } from "../src/catalog/operations/SwarmMissionControl.js";
import { DesignOSRenderer } from "../src/renderer/DesignOSRenderer.js";

const container = dom.window.document.getElementById("root")!;

const only = (type: string, props: object) => ({ layout: "stack", components: [{ id: "w", type, props }] });

/** Renders each spec in turn. Returns React's key warnings and the last text. */
async function update(...specs: any[]) {
  const root = createRoot(container);
  const warnings: string[] = [];
  const realError = console.error;
  console.error = (...args) => warnings.push(args.map(String).join(" "));
  try {
    for (const spec of specs) {
      await act(async () => root.render(React.createElement(DesignOSRenderer, { spec })));
    }
    return { warnings, text: container.textContent ?? "" };
  } finally {
    console.error = realError;
    await act(async () => root.unmount());
  }
}

const table = (key: string, ...labels: string[]) => ({
  title: "t",
  columns: labels.map((label) => ({ key, label })),
  rows: [{ [key]: "cell" }],
});
const board = (...columns: object[]) => ({ title: "t", columns });
const column = (id: string, name: string, tasks: object[] = []) => ({ id, name, color: "zinc", tasks });
const task = (id: string, title: string) => ({ id, title, priority: "low", assignee: "a" });
const agent = (id: string, name: string) => ({ id, name, role: "r", status: "idle", currentTask: "c" });
const action = (id: string, label: string) => ({ id, label, blastRadius: "low" });
const swarm = (extra: object) => ({ ...swarmDefaultProps, rootCauseAlert: undefined, agents: [], actions: [], ...extra });

// The last version has a new id: that is when React leaves items with a repeated key behind.
const cases: [string, string, object, object][] = [
  ["table columns", "data_table", table("same", "alpha", "beta"), table("other", "delta")],
  ["board columns", "kanban_board", board(column("same", "alpha"), column("same", "beta")), board(column("other", "delta"))],
  ["board tasks", "kanban_board", board(column("c", "c", [task("same", "alpha"), task("same", "beta")])), board(column("c", "c", [task("other", "delta")]))],
  ["agents", "swarm_mission_control", swarm({ agents: [agent("same", "alpha"), agent("same", "beta")] }), swarm({ agents: [agent("other", "delta")] })],
  ["actions", "swarm_mission_control", swarm({ actions: [action("same", "alpha"), action("same", "beta")] }), swarm({ actions: [action("other", "delta")] })],
];

for (const [what, type, before, after] of cases) {
  test(`${what} that share an id are all shown and all replaced`, async () => {
    const first = await update(only(type, before));
    assert.deepEqual(first.warnings, []);
    assert.match(first.text, /alpha.*beta/);
    const last = await update(only(type, before), only(type, after));
    assert.match(last.text, /delta/);
    assert.doesNotMatch(last.text, /alpha|beta/);
  });
}

test("a widget may use the id of the row that groups metric cards", async () => {
  const { warnings, text } = await update({
    layout: "dashboard",
    components: [
      { id: "m", type: "metric_card", props: { title: "alpha", value: "1" } },
      { id: "metrics-grid-row", type: "alert_banner", props: { title: "beta", message: "m" } },
    ],
  });
  assert.deepEqual(warnings, []);
  assert.match(text, /alpha.*beta/);
});
