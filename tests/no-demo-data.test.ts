import "./offline.js";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { defaultCatalog } from "../src/catalog/registry.js";
import { KanbanBoard } from "../src/catalog/operations/KanbanBoard.js";
import { SwarmMissionControl } from "../src/catalog/operations/SwarmMissionControl.js";
import { CTASection } from "../src/catalog/marketing/CTASection.js";
import { DesignOSComposer } from "../src/engine/composer.js";
import { DesignOSRenderer } from "../src/renderer/DesignOSRenderer.js";
import type { UISpec } from "../src/engine/types.js";

const render = (type: string, props: Record<string, unknown>) =>
  renderToString(
    React.createElement(DesignOSRenderer, {
      spec: { layout: "stack", components: [{ id: "a", type, props }] } as UISpec,
    })
  );

test("a composed card shows its own period, not the catalog sample note", async () => {
  const { spec } = await new DesignOSComposer().compose("dashboard doanh thu");
  const html = renderToString(React.createElement(DesignOSRenderer, { spec }));
  assert.ok(html.includes("so với tuần trước"));
  assert.ok(!html.includes("Đạt 112% mục tiêu tháng"));
});

test("a table without rows reports the missing data instead of sample orders", () => {
  const html = render("data_table", { title: "Đơn hàng của tôi" });
  assert.ok(!html.includes("Nguyễn Văn A"));
  assert.ok(html.includes("Lỗi xác thực"));
  assert.ok(html.includes("rows"));
});

test("a healthy swarm shows no alert and no approve button", () => {
  const html = render("swarm_mission_control", {
    title: "Production",
    swarmHealth: "healthy",
    activeAgentsCount: 1,
    totalTasksCompleted: 2,
    agents: [],
  });
  assert.ok(html.includes("HEALTHY"));
  assert.ok(!html.includes("CRITICAL"));
  assert.ok(!html.includes("<button"));
});

test("the sign-up block does not invent a guarantee", () => {
  const html = renderToString(
    React.createElement(CTASection, {
      headline: "h",
      subheadline: "s",
      buttonText: "b",
      showEmailInput: true,
    })
  );
  assert.ok(!html.includes("Không cần thẻ tín dụng"));
});

test("a board or swarm used directly without its list is empty, not invented", () => {
  const board = renderToString(React.createElement(KanbanBoard as any, { title: "Sprint" }));
  assert.ok(board.includes("Chưa có cột công việc"));
  const swarm = { title: "Prod", swarmHealth: "healthy", activeAgentsCount: 0, totalTasksCompleted: 0 };
  assert.ok(!renderToString(React.createElement(SwarmMissionControl as any, swarm)).includes("Astra"));
});

test("every catalog sample still renders when passed in full", () => {
  const errorBox = /Lỗi xác thực|Lỗi hiển thị|Component không tồn tại/;
  assert.match(render("data_table", {}), errorBox);
  assert.match(render("no_such_widget", {}), errorBox);
  for (const [id, meta] of Object.entries(defaultCatalog)) {
    const sample = meta.defaultProps as { title?: string; headline?: string };
    const html = render(id, meta.defaultProps);
    assert.ok(html.includes((sample.title ?? sample.headline)!.split("?")[0]), id);
    assert.doesNotMatch(html, errorBox, id);
  }
});
