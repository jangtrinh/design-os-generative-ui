import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";

const repo = path.resolve(import.meta.dirname, "..");
const work = mkdtempSync(path.join(tmpdir(), "self-check-"));
after(() => rmSync(work, { recursive: true, force: true }));

const skipped = new Set(["node_modules", ".git", "assets", "playground", "src", "tests", "images"]);
let copies = 0;

function check(breakIt: (at: (rel: string) => string) => void) {
  const copy = path.join(work, String(copies++));
  cpSync(repo, copy, { recursive: true, filter: (from) => !skipped.has(path.basename(from)) || from === repo });
  breakIt((rel) => path.join(copy, rel));
  const { status, stderr } = spawnSync("python3", ["scripts/self_check.py"], { cwd: copy, encoding: "utf8" });
  return { status, stderr };
}

const SKILL = "skills/design-os-generative-ui/SKILL.md";

test("an intact copy passes", () => {
  const { status, stderr } = check(() => {});
  assert.equal(status, 0, stderr);
});

test("other valid manifest and frontmatter shapes pass", () => {
  const { status, stderr } = check((at) => {
    const pkg = JSON.parse(readFileSync(at("package.json"), "utf8"));
    pkg.exports = { ".": { import: { types: "./dist/index.d.ts", default: "./dist/index.js" } } };
    writeFileSync(at("package.json"), JSON.stringify(pkg));
    writeFileSync(at(SKILL), "---\nname: design-os-generative-ui\ndescription: >\n  Use when testing.\n---\n");
  });
  assert.equal(status, 0, stderr);
});

const broken: [string, RegExp, (at: (rel: string) => string) => void][] = [
  ["a missing Claude plugin manifest", /\.claude-plugin\/plugin\.json/, (at) => rmSync(at(".claude-plugin/plugin.json"))],
  ["a truncated Claude plugin manifest", /\.claude-plugin\/plugin\.json/, (at) => writeFileSync(at(".claude-plugin/plugin.json"), "{")],
  ["an empty skill", /SKILL\.md/, (at) => writeFileSync(at(SKILL), "")],
  ["a skill without frontmatter", /SKILL\.md/, (at) => writeFileSync(at(SKILL), "# Title\n")],
  ["a skill without a description", /description/, (at) => writeFileSync(at(SKILL), "---\nname: design-os-generative-ui\n---\n# Title\n")],
  ["a skill with an empty block description", /description/, (at) => writeFileSync(at(SKILL), "---\nname: design-os-generative-ui\ndescription: >\n---\n")],
  ["a skill whose name is not its folder", /name/, (at) => writeFileSync(at(SKILL), "---\nname: other\ndescription: d\n---\n")],
  ["a missing package.json", /package\.json/, (at) => rmSync(at("package.json"))],
  ["a manifest version that is not the package version", /\.codex-plugin\/plugin\.json.*9\.9\.9/, (at) => {
    const manifest = JSON.parse(readFileSync(at(".codex-plugin/plugin.json"), "utf8"));
    writeFileSync(at(".codex-plugin/plugin.json"), JSON.stringify({ ...manifest, version: "9.9.9" }));
  }],
  ["a missing build", /dist\/index\.js/, (at) => rmSync(at("dist"), { recursive: true })],
];

for (const [what, message, breakIt] of broken) {
  test(`${what} fails the check and is named`, () => {
    const { status, stderr } = check(breakIt);
    assert.equal(status, 1);
    assert.match(stderr, message);
  });
}
