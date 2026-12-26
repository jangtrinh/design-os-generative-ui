import "./offline.js";
import { dom } from "./dom.js";
import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { SwarmMissionControl, swarmDefaultProps } from "../src/catalog/operations/SwarmMissionControl.js";
import { defaultCatalog } from "../src/catalog/registry.js";
import { ActionContractSchema } from "../src/catalog/types.js";
import { DesignOSComposer } from "../src/engine/composer.js";
import { dispatchDesignOSAction, listenDesignOSActions } from "../src/engine/events.js";
import { DesignOSRenderer } from "../src/renderer/DesignOSRenderer.js";

const h = React.createElement;
const container = dom.window.document.getElementById("root")!;
const unlabelled = { id: "restart", label: "Restart" } as any;

async function clickEach(node: React.ReactNode) {
  const root = createRoot(container);
  const events: any[] = [];
  const stop = listenDesignOSActions((detail) => events.push(detail.action));
  await act(async () => root.render(node));
  const buttons = [...container.querySelectorAll("button")];
  const labels = buttons.map((b) => b.textContent);
  await act(async () => buttons.forEach((b) => b.click()));
  stop();
  await act(async () => root.unmount());
  return { labels, events };
}

const swarm = (actions: unknown[]) => ({ ...swarmDefaultProps, rootCauseAlert: undefined, actions }) as any;

test("an action without an impact level counts as critical in the schema", () => {
  assert.equal(ActionContractSchema.parse(unlabelled).blastRadius, "critical");
  assert.equal(ActionContractSchema.parse({ ...unlabelled, blastRadius: "low" }).blastRadius, "low");
});

test("a rendered action without an impact level is marked and reported as critical", async () => {
  const spec = { layout: "stack", components: [{ id: "s", type: "swarm_mission_control", props: swarm([unlabelled, { ...unlabelled, id: "read", blastRadius: "low" }]) }] } as any;
  const { labels, events } = await clickEach(h(DesignOSRenderer, { spec }));
  assert.deepEqual(labels, ["Restart ⚠️", "Restart"]);
  assert.deepEqual(events.map((a) => a.blastRadius), ["critical", "low"]);
});

test("the component used on its own marks and reports it the same way", async () => {
  const direct: any[] = [];
  const { labels, events } = await clickEach(h(SwarmMissionControl, { ...swarm([unlabelled]), onAction: (a: any) => direct.push(a) }));
  assert.deepEqual(labels, ["Restart ⚠️"]);
  assert.equal(events[0].blastRadius, "critical");
  assert.equal(direct[0].blastRadius, "critical");
});

test("a dispatched action without an impact level arrives as critical", () => {
  const seen: any[] = [];
  const stop = listenDesignOSActions((detail) => seen.push(detail.action.blastRadius));
  dispatchDesignOSAction(unlabelled);
  dispatchDesignOSAction({ ...unlabelled, blastRadius: "medium" });
  stop();
  assert.deepEqual(seen, ["critical", "medium"]);
});

test("a composed widget takes the level of its actions unless it states one", async () => {
  const widget = (extra: object) => ({
    ops: { ...defaultCatalog.kanban_board, id: "ops", name: "Restartable", system1Criteria: "restartable", description: "", ...extra },
  }) as any;
  const compose = async (extra: object) =>
    (await new DesignOSComposer({ localOnly: true }, widget(extra)).compose("restartable")).spec;
  const level = async (extra: object) => (await compose(extra)).blastRadius;
  assert.equal(await level({}), "low");
  assert.equal(await level({ actions: [unlabelled] }), "critical");
  assert.equal(await level({ actions: [{ ...unlabelled, blastRadius: "medium" }] }), "medium");
  assert.equal(await level({ actions: [unlabelled], blastRadius: "low" }), "low");
  const { components } = await compose({ actions: [unlabelled] });
  assert.equal(components[0].actions?.[0].blastRadius, "critical");
});
