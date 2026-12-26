import "./offline.js";
import assert from "node:assert/strict";
import test from "node:test";
import { DesignOSComposer } from "../src/engine/composer.js";
import { JevAdapter } from "../src/engine/jev-adapter.js";

test("suites run without the cloud key and cannot open a connection", async () => {
  assert.equal(new JevAdapter().isAvailable(), false);
  await assert.rejects(fetch("https://api.typesafe.ai/v1/systemone"), /Network call blocked/);
});

test("compose still answers when no engine is reachable", async () => {
  const { spec, telemetry } = await new DesignOSComposer().compose("dashboard doanh thu");
  assert.equal(telemetry.engine, "deterministic");
  assert.ok(spec.components.length > 0);
});
