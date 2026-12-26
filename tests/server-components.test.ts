import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import test from "node:test";

const repo = path.resolve(import.meta.dirname, "..");

/** Loads the build the way a server component bundle does: a "use client" module becomes a stub. */
const script = `
  import { registerHooks } from "node:module";
  registerHooks({
    load(url, context, nextLoad) {
      const loaded = nextLoad(url, context);
      const source = String(loaded.source ?? "");
      if (!/^["']use client["']/.test(source)) return loaded;
      const names = [...source.matchAll(/^export (?:const|function|class) (\\w+)/gm)].map((m) => m[1]);
      const stubs = names.map((n) => "export const " + n + " = () => { throw new Error('client only'); };");
      return { ...loaded, source: stubs.join("\\n") };
    },
  });
  globalThis.fetch = async () => { throw new Error("offline"); };
  const { DesignOSComposer, DesignOSRenderer, defaultCatalog } = await import("./dist/index.js");
  const { spec } = await new DesignOSComposer({ localOnly: true }).compose("Dashboard doanh thu");
  for (const { type, props } of spec.components) defaultCatalog[type].schema.parse(props);
  let clientOnly = false;
  try { DesignOSRenderer({}); } catch (err) { clientOnly = err.message === "client only"; }
  console.log(JSON.stringify({ components: spec.components.length, clientOnly }));
`;

test("a server component can import the package, compose and validate, and the renderer is a client component", () => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ["--conditions=react-server", "--input-type=module", "-e", script],
    { cwd: repo, encoding: "utf8", env: { ...process.env, TYPESAFE_API_KEY: "" } }
  );
  assert.equal(status, 0, stderr);
  assert.deepEqual(JSON.parse(stdout), { components: 5, clientOnly: true });
});
