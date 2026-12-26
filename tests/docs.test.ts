import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import ts from "typescript";
import { defaultCatalog } from "../src/catalog/registry.js";

const repo = path.resolve(import.meta.dirname, "..");
const read = (rel: string) => readFileSync(path.join(repo, rel), "utf8");
const SKILL = "skills/design-os-generative-ui/SKILL.md";
const DOCS = [
  "README.md", "PRIVACY.md", "SECURITY.md", "CONTRIBUTING.md", "llms.txt", "docs/llms.txt", "docs/index.html",
  "docs/cookbook.md", "docs/_config.yml", SKILL, "package.json", ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json", ".codex-plugin/plugin.json", ".factory-plugin/plugin.json", ".factory-plugin/marketplace.json",
];

test("the docs describe no feature or speed the code does not have", () => {
  const absent = /morphdom|saniti[sz]|createStreamRenderer|DesignOSBridge|sendPrompt|stream-first|webgl|katex|mermaid|chart\.js|three\.js|60 ?fps|6\.5\d? ?ms|50 ?ms|completely offline|100% local/i;
  // Rows about sibling projects describe those projects.
  const sibling = /SVG Animation Engine|3D Blender Agent/;
  const found = DOCS.flatMap((rel) =>
    read(rel).split("\n").flatMap((line, i) => {
      const hit = sibling.test(line) ? null : line.match(absent);
      return hit ? [`${rel}:${i + 1} ${hit[0]}`] : [];
    })
  );
  assert.deepEqual(found, []);
});

test("the code samples in the docs compile against the package", () => {
  const samples = new Map<string, string>();
  for (const rel of ["README.md", "docs/cookbook.md", SKILL]) {
    for (const [, lang, code] of read(rel).matchAll(/```(tsx?)\n([\s\S]*?)```/g)) {
      const name = code.match(/^\/\/ (\S+\.tsx?)\n/)?.[1] ?? `sample-${samples.size}.${lang}`;
      samples.set(path.join(repo, "docs-samples", path.basename(rel, ".md"), name), code);
    }
  }
  assert.ok(samples.size >= 5, `only ${samples.size} samples found`);

  const options: ts.CompilerOptions = {
    strict: true, noEmit: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.Preserve, moduleResolution: ts.ModuleResolutionKind.Bundler, types: ["node"],
  };
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile, directoryExists } = host;
  host.fileExists = (file) => samples.has(file) || fileExists(file);
  host.readFile = (file) => samples.get(file) ?? readFile(file);
  host.directoryExists = (dir) => [...samples.keys()].some((file) => file.startsWith(dir)) || directoryExists!(dir);
  host.getSourceFile = (file, version, ...rest) =>
    samples.has(file) ? ts.createSourceFile(file, samples.get(file)!, version) : getSourceFile(file, version, ...rest);

  const problems = ts.getPreEmitDiagnostics(ts.createProgram([...samples.keys()], options, host));
  assert.deepEqual(problems.map((p) => `${p.file?.fileName.split("docs-samples/")[1]}: ${ts.flattenDiagnosticMessageText(p.messageText, " ")}`), []);
});

test("every npm script the docs name exists", () => {
  const scripts = JSON.parse(read("package.json")).scripts;
  for (const rel of DOCS) {
    for (const [, name] of read(rel).matchAll(/npm run ([\w:-]+)/g)) assert.ok(name in scripts, `${rel}: npm run ${name}`);
  }
});

test("the README lists the catalog as it is", () => {
  const section = read("README.md").split("\n## Catalog\n")[1].split("\n### ")[0];
  const listed = [...section.matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]);
  assert.deepEqual(listed, Object.keys(defaultCatalog));
});

test("copies of the same text agree", () => {
  assert.equal(read("llms.txt"), read("docs/llms.txt"));
  const { document } = new JSDOM(read("docs/index.html")).window;
  const data = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
  const faq = data["@graph"].find((node: any) => node["@type"] === "FAQPage").mainEntity;
  const shown = [...document.querySelectorAll("#faq details")].map((d) => [
    d.querySelector("summary")!.textContent!.trim(),
    d.querySelector("p")!.textContent!.trim(),
  ]);
  assert.deepEqual(faq.map((q: any) => [q.name, q.acceptedAnswer.text]), shown);
});
