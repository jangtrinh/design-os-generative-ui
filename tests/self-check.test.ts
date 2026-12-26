import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

const broken: [string, RegExp, (at: (rel: string) => string) => void][] = [
  ["a missing Claude plugin manifest", /\.claude-plugin\/plugin\.json/, (at) => rmSync(at(".claude-plugin/plugin.json"))],
  ["a truncated Claude plugin manifest", /\.claude-plugin\/plugin\.json/, (at) => writeFileSync(at(".claude-plugin/plugin.json"), "{")],
  ["an empty skill", /SKILL\.md/, (at) => writeFileSync(at(SKILL), "")],
  ["a skill without frontmatter", /SKILL\.md/, (at) => writeFileSync(at(SKILL), "# Title\n")],
  ["a skill without a description", /description/, (at) => writeFileSync(at(SKILL), "---\nname: design-os-generative-ui\n---\n# Title\n")],
  ["a skill whose name is not its folder", /name/, (at) => writeFileSync(at(SKILL), "---\nname: other\ndescription: d\n---\n")],
  ["a missing package.json", /package\.json/, (at) => rmSync(at("package.json"))],
  ["a missing build", /dist\/index\.js/, (at) => rmSync(at("dist"), { recursive: true })],
];

for (const [what, message, breakIt] of broken) {
  test(`${what} fails the check and is named`, () => {
    const { status, stderr } = check(breakIt);
    assert.equal(status, 1);
    assert.match(stderr, message);
  });
}
