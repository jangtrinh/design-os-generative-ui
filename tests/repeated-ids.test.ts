import "./offline.js";
import { dom } from "./dom.js";
import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { swarmDefaultProps } from "../src/catalog/operations/SwarmMissionControl.js";
import { DesignOSRenderer } from "../src/renderer/DesignOSRenderer.js";

const container = dom.window.document.getElementById("root")!;

/** Renders each version of one widget in turn. Returns React's key warnings and the last text. */
async function update(type: string, ...versions: object[]) {
  const root = createRoot(container);
  const warnings: string[] = [];
  const realError = console.error;
  console.error = (...args) => warnings.push(args.map(String).join(" "));
  try {
    for (const props of versions) {
      const spec = { layout: "stack", components: [{ id: "w", type, props }] } as any;
      await act(async () => root.render(React.createElement(DesignOSRenderer, { spec })));
    }
    return { warnings, text: container.textContent ?? "" };
  } finally {
    console.error = realError;
    await act(async () => root.unmount());
  }
}

const table = (...labels: string[]) => ({
  title: "t",
  columns: labels.map((label) => ({ key: "same", label })),
  rows: [{ same: "cell" }],
});
const column = (id: string, name: string, ...tasks: string[]) => ({
  id, name, color: "zinc", tasks: tasks.map((title) => ({ id: "same", title, priority: "low", assignee: "a" })),
});
const agent = (name: string) => ({ id: "same", name, role: "r", status: "idle", currentTask: "c" });
const action = (label: string) => ({ id: "same", label, blastRadius: "low" });
const swarm = (extra: object) => ({ ...swarmDefaultProps, rootCauseAlert: undefined, agents: [], actions: [], ...extra });

const cases: [string, string, object, object][] = [
  ["table columns", "data_table", table("alpha", "beta", "gamma"), table("delta")],
  ["board columns", "kanban_board", { title: "t", columns: [column("same", "alpha"), column("same", "beta")] }, { title: "t", columns: [column("other", "delta")] }],
  ["board tasks", "kanban_board", { title: "t", columns: [column("c", "c", "alpha", "beta", "gamma")] }, { title: "t", columns: [column("c", "c", "delta")] }],
  ["agents", "swarm_mission_control", swarm({ agents: [agent("alpha"), agent("beta")] }), swarm({ agents: [agent("delta")] })],
  ["actions", "swarm_mission_control", swarm({ actions: [action("alpha"), action("beta")] }), swarm({ actions: [action("delta")] })],
];

for (const [what, type, before, after] of cases) {
  test(`${what} that share an id are all shown and all replaced`, async () => {
    const first = await update(type, before);
    assert.deepEqual(first.warnings, []);
    assert.match(first.text, /alpha.*beta/);
    const last = await update(type, before, after);
    assert.match(last.text, /delta/);
    assert.doesNotMatch(last.text, /alpha|beta|gamma/);
  });
}
