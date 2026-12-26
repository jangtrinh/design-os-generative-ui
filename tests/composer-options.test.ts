import "./offline.js";
import assert from "node:assert/strict";
import test from "node:test";
import { DesignOSComposer } from "../src/engine/composer.js";
import type { ComposeOptions } from "../src/engine/types.js";

async function urlsFor(initial: ComposeOptions, perCall: Partial<ComposeOptions> = {}) {
  const urls: string[] = [];
  const blocked = globalThis.fetch;
  globalThis.fetch = async (input) => {
    urls.push(String(input));
    throw new Error("offline");
  };
  let error: Error | undefined;
  try {
    await new DesignOSComposer(initial).compose("abc", perCall);
  } catch (err) {
    error = err as Error;
  } finally {
    globalThis.fetch = blocked;
  }
  return { urls, error };
}

const withKey = async <T>(run: () => Promise<T>): Promise<T> => {
  process.env.TYPESAFE_API_KEY = "test-only";
  try {
    return await run();
  } finally {
    delete process.env.TYPESAFE_API_KEY;
  }
};

for (const localEndpoint of [
  "https://models.example.com/predict",
  "http://192.168.1.20:8000/predict",
  "http://127.0.0.1.example.com/predict",
  "http://localhost@example.com/predict",
  "http://0.0.0.0:8000/predict",
  "not a url",
]) {
  test(`localOnly accepts this machine only, not ${localEndpoint}`, async () => {
    for (const [initial, perCall] of [
      [{ localOnly: true, localEndpoint }, {}],
      [{ localEndpoint }, { localOnly: true }],
      [{ localOnly: true }, { localEndpoint }],
    ]) {
      const { urls, error } = await urlsFor(initial, perCall);
      assert.deepEqual(urls, []);
      assert.match(error?.message ?? "", /localEndpoint/);
    }
  });
}

for (const localEndpoint of [
  "http://127.0.0.1:9000/predict",
  "http://127.1.2.3/predict",
  "http://localhost:8000/predict",
  "http://laya.localhost/predict",
  "http://[::1]:8000/predict",
]) {
  test(`localOnly allows ${localEndpoint}`, async () => {
    const { urls, error } = await urlsFor({ localOnly: true, localEndpoint });
    assert.equal(error, undefined);
    assert.deepEqual(urls, [localEndpoint]);
  });
}

test("a relative localEndpoint is judged by the page it is used on", async () => {
  const options = { localOnly: true, localEndpoint: "/api/laya" };
  try {
    Object.assign(globalThis, { location: { href: "https://app.example.com/" } });
    assert.deepEqual((await urlsFor(options)).urls, []);
    Object.assign(globalThis, { location: { href: "http://localhost:4100/" } });
    assert.deepEqual((await urlsFor(options)).urls, ["/api/laya"]);
  } finally {
    Reflect.deleteProperty(globalThis, "location");
  }
});

test("a remote localEndpoint is still allowed without localOnly", async () => {
  const { urls } = await urlsFor({ localEndpoint: "https://models.example.com/predict" });
  assert.deepEqual(urls, ["https://models.example.com/predict"]);
});

test("localEndpoint can be set for one call", async () => {
  const { urls } = await urlsFor({}, { localEndpoint: "http://127.0.0.1:9100/predict" });
  assert.deepEqual(urls, ["http://127.0.0.1:9100/predict"]);
});

test("forceCloud works from the constructor, and localOnly still wins", async () => {
  await withKey(async () => {
    assert.deepEqual((await urlsFor({ forceCloud: true })).urls, ["https://api.typesafe.ai/v1/systemone"]);
    assert.deepEqual((await urlsFor({ forceCloud: true, localOnly: true })).urls, []);
    assert.deepEqual((await urlsFor({ localOnly: true }, { forceCloud: true, localOnly: undefined })).urls, []);
  });
});

test("localTimeoutMs works from the constructor", async () => {
  const blocked = globalThis.fetch;
  globalThis.fetch = (_input, init) =>
    new Promise((_resolve, reject) => init!.signal!.addEventListener("abort", () => reject(new Error("aborted"))));
  try {
    const { telemetry } = await new DesignOSComposer({ localTimeoutMs: 20 }).compose("abc");
    assert.ok(telemetry.latencyMs < 300, `took ${telemetry.latencyMs}ms`);
  } finally {
    globalThis.fetch = blocked;
  }
});
