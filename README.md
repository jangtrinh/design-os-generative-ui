# DESIGN:OS Generative UI (`design-os-generative-ui`)

**Turn a sentence into a React screen built only from components you approved.**

You pass a prompt. The library picks widgets from a catalog, returns a small JSON spec, checks every widget's props with Zod, and renders the result with React. No model writes HTML, JSX or CSS, so the screen always uses your components.

<p align="center">
  <img src="docs/images/cover.png" alt="Line drawing of a control panel with a button, a toggle and a rocker switch" width="840">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm_Shield_1.0.0-202020?style=flat-square&labelColor=202020&color=444444" alt="PolyForm Shield 1.0.0 License"></a>
  <img src="https://img.shields.io/badge/Claude_Code_%C2%B7_Codex_%C2%B7_Gemini_%C2%B7_Antigravity-skill-202020?style=flat-square&labelColor=202020&color=444444" alt="Compatible agents">
  <a href="commands/doctor.md"><img src="https://img.shields.io/badge/diagnostics-%2Fdoctor-202020?style=flat-square&labelColor=202020&color=444444" alt="Doctor command"></a>
  <a href="https://jangtrinh.github.io/design-os-generative-ui/"><img src="https://img.shields.io/badge/live_docs-GitHub_Pages-202020?style=flat-square&labelColor=202020&color=444444" alt="Live GitHub Pages"></a>
  <a href="https://buymeacoffee.com/jangtrinh"><img src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=black" alt="Buy Me a Coffee"></a>
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> · <a href="#replace-the-sample-data">Real data</a> · <a href="#how-it-works">How it works</a> · <a href="#catalog">Catalog</a> · <a href="#install-the-agent-skill">Agent skill</a> · <a href="#limits">Limits</a>
</p>

---

## Why this exists

Many generative UI tools ask a language model to write markup. The output can be slow, can break your layout, and has to be treated as untrusted code. This library asks a model for one thing only: which widget and which layout fit the prompt.

| Question | When a model writes markup | With this library |
| :--- | :--- | :--- |
| What does the model return? | HTML or JSX | The id of a widget in your catalog and a layout name |
| What if the answer is wrong? | The page can break | The next layer decides, or an error box names the bad field |
| Whose components appear? | Whatever the model writes | Yours |
| Where do the figures come from? | The model may invent them | **Your app.** The spec holds sample data until you replace it |

---

## Quickstart

You need React 18 or 19 and Tailwind CSS in your app. The form in step 2 needs React 19. The package is installed from GitHub; it is not on npm.

```bash
npm install github:jangtrinh/design-os-generative-ui
```

The widgets are styled with Tailwind classes, so Tailwind has to scan the package. With Tailwind 4, add this line to your main CSS file and adjust the path to your `node_modules`:

```css
@source "../node_modules/design-os-generative-ui/dist";
```

With Tailwind 3, add `"./node_modules/design-os-generative-ui/dist/**/*.js"` to `content`.

The widgets follow dark mode through Tailwind's `dark:` classes, but they do not paint the page. If your app supports dark mode, give the page a dark background too, or the screen title is white on white.

**1. Compose on the server.** This Next.js server action turns a prompt into a spec:

```ts
// app/actions.ts
"use server";

import { DesignOSComposer } from "design-os-generative-ui";

const composer = new DesignOSComposer({ localOnly: true });

export async function composeScreen(prompt: string) {
  const { spec } = await composer.compose(prompt);
  return spec;
}
```

`localOnly` keeps prompts on this machine. Without it, a prompt can go to a paid cloud API: see [Where prompts go](#where-prompts-go).

**2. Render on the client.**

```tsx
// app/screen.tsx
"use client";

import { useState } from "react";
import { DesignOSRenderer, type UISpec } from "design-os-generative-ui";
import { composeScreen } from "./actions";

export function Screen() {
  const [spec, setSpec] = useState<UISpec | null>(null);
  const [error, setError] = useState<Error | null>(null);

  return (
    <main>
      <form action={async (form) => setSpec(await composeScreen(String(form.get("prompt"))))}>
        <input name="prompt" aria-label="Prompt" defaultValue="Dashboard doanh thu tuần này" />
        <button>Compose</button>
      </form>
      {error && <p role="alert">{error.message}</p>}
      {spec && <DesignOSRenderer spec={spec} onError={setError} />}
    </main>
  );
}
```

**3. Replace the sample data** before anyone relies on the screen.

---

## Replace the sample data

> **`compose()` returns sample figures, not yours.** A dashboard spec arrives with "$54,120" in revenue and four invented orders. The library has no access to your data. Your app must replace the props of every widget it shows.

Each widget in a spec has an `id`. Look up real props by that `id`, and drop any widget you have no data for:

```ts
// app/with-real-data.ts
import type { UISpec } from "design-os-generative-ui";

export function withRealData(spec: UISpec, data: Record<string, Record<string, unknown>>): UISpec {
  return {
    ...spec,
    components: spec.components.flatMap((widget) => {
      const props = data[widget.id];
      return props ? [{ ...widget, props }] : [];
    }),
  };
}
```

```ts
// app/revenue-screen.ts
import type { UISpec } from "design-os-generative-ui";
import { withRealData } from "./with-real-data";

type Order = { code: string; total: string };

export function revenueScreen(spec: UISpec, revenue: string, orders: Order[]) {
  return withRealData(spec, {
    "metric-1": { title: "Revenue", value: revenue, period: "today" },
    "table-main": {
      title: "Latest orders",
      columns: [{ key: "code", label: "Order" }, { key: "total", label: "Total" }],
      rows: orders,
    },
  });
}
```

Replace the whole `props` object. Spreading the old props first would keep sample text, such as a trend of "+18.4%", next to your real figure. The renderer checks the new props and shows an error box that names a missing field.

Some optional fields have a Vietnamese default. A metric card without `period` says "so với tháng trước" (compared with last month), and a price without `period` says "/tháng" (per month). Pass these fields so the screen says only what you mean.

---

## How it works

```text
prompt
  │
  ▼
DesignOSComposer.compose()        asks which widget and which layout fit
  │   1. Laya, a decision server you run on this machine (optional)
  │   2. TypeSafe JEV, a paid cloud API (only with a key, and only if localOnly is off)
  │   3. built-in keyword rules (always available)
  ▼
UISpec                            JSON: layout, title, widgets with sample props
  │
  ▼
your app replaces the sample props
  │
  ▼
<DesignOSRenderer spec={spec} />  checks props with Zod, then renders React components
```

- A layer's answer is used only if it names a widget in your catalog with a confidence of at least `cascadeThreshold` (0.30 by default). Otherwise the next layer decides.
- Neither Laya nor a TypeSafe key comes with this package. Without both, the keyword rules do all the work.
- `compose()` also returns `telemetry`: the engine that answered, the time it took, and the widgets it chose. This repository publishes no speed figure. Measure `telemetry.latencyMs` on your own machine.
- A bad widget does not take the page down. It is replaced by an error box, and `onError` receives the error.

### Where prompts go

| Setup | Who receives the prompt |
| :--- | :--- |
| `localOnly: true` | Only a server on this machine |
| No `TYPESAFE_API_KEY`, default options | Only `127.0.0.1:8000` |
| `TYPESAFE_API_KEY` set, no Laya server running | **`api.typesafe.ai`, for every prompt** |
| `TYPESAFE_API_KEY` set, Laya running | `api.typesafe.ai`, when Laya has no usable answer |

There is no analytics. [`PRIVACY.md`](PRIVACY.md) lists exactly what a request contains.

### Options

Pass these to the constructor, or to one `compose()` call to override them.

| Option | Default | Meaning |
| :--- | :--- | :--- |
| `localOnly` | `false` | Never call the cloud. `compose()` throws if `localEndpoint` is not on this machine |
| `forceCloud` | `false` | Skip Laya and ask TypeSafe first. `localOnly` still wins |
| `localEndpoint` | `http://127.0.0.1:8000/predict` | Address of your Laya server |
| `cascadeThreshold` | `0.30` | Lowest confidence that is accepted |
| `localTimeoutMs` | `500` | Time limit for Laya |
| `cloudTimeoutMs` | `3000` | Time limit for TypeSafe |

---

## Catalog

| Widget | What it shows | Interactive parts |
| :--- | :--- | :--- |
| `metric_card` | One figure with its trend | None |
| `trend_chart` | An SVG line or bar chart | None |
| `data_table` | Rows and columns with status labels | Search box |
| `alert_banner` | An info, success, warning or critical message | Dismiss button. The action button does nothing yet |
| `hero_section` | A headline with two buttons | The buttons do nothing yet |
| `feature_grid` | Feature cards with icons | None |
| `pricing_table` | Price plans side by side | The buttons do nothing yet |
| `cta_section` | A closing call to action with an email field | The button does nothing yet |
| `kanban_board` | Tasks in columns | None. Cards cannot be dragged |
| `swarm_mission_control` | Agent status, an alert and action buttons | The buttons send [action events](#action-events) |

### Add your own widget

```tsx
// app/catalog.tsx
import { z } from "zod";
import { defaultCatalog, type CatalogRegistry } from "design-os-generative-ui";

const schema = z.object({ code: z.string(), status: z.string() });

function Shipment({ code, status }: z.infer<typeof schema>) {
  return <p>{code}: {status}</p>;
}

export const catalog: CatalogRegistry = {
  ...defaultCatalog,
  shipment: {
    id: "shipment",
    name: "Shipment tracker",
    category: "dashboard",
    description: "Where one parcel is",
    system1Criteria: "track a parcel, shipment status, delivery time",
    schema,
    defaultProps: { code: "SAMPLE-1", status: "sample" },
    component: Shipment,
  },
};
```

Pass the same catalog to both sides: `new DesignOSComposer(options, catalog)` and `<DesignOSRenderer catalog={catalog} />`. In Next.js, import it in the client component that renders. A server component cannot pass it as a prop, because it contains functions.

The library uses Zod 3. Use the same major version for your schemas.

### Action events

Buttons in `swarm_mission_control` send a browser event. Your app decides what it means:

```tsx
// app/use-actions.ts
import { useEffect } from "react";
import { listenDesignOSActions } from "design-os-generative-ui";

type Known = { permission: string; run: () => void };

export function useActions(known: Map<string, Known>, can: (permission: string) => boolean) {
  useEffect(
    () =>
      listenDesignOSActions(({ action }) => {
        const entry = known.get(action.id);
        if (entry && can(entry.permission)) entry.run();
      }),
    [known, can]
  );
}
```

**Your app must check the `id` and the permission itself.** The label, `blastRadius` and `requiredPermission` in an event come from the spec, and the library does not enforce them. Look the `id` up in your own list, take the permission from that list, and check it again on the server.

An action that does not state its `blastRadius` counts as `critical` and is marked ⚠️ on its button.

---

## Install the agent skill

The skill teaches a coding agent how to use this library in your project. It is separate from the npm package: the skill is text, and your app still needs the package from the [Quickstart](#quickstart).

### Claude Code

Run these two commands inside Claude Code:

```text
/plugin marketplace add jangtrinh/design-os-generative-ui
/plugin install design-os-generative-ui@design-os-generative-ui
```

### OpenAI Codex

Install to your personal Codex skills directory:

```bash
git clone https://github.com/jangtrinh/design-os-generative-ui.git /tmp/design-os-generative-ui
mkdir -p ~/.codex/skills/design-os-generative-ui ~/.codex/prompts
cp -R /tmp/design-os-generative-ui/skills/design-os-generative-ui/* ~/.codex/skills/design-os-generative-ui/
cp /tmp/design-os-generative-ui/prompts/doctor.md ~/.codex/prompts/design-os-generative-ui-doctor.md
rm -rf /tmp/design-os-generative-ui
```

### Gemini CLI & Google Antigravity

```bash
git clone https://github.com/jangtrinh/design-os-generative-ui.git /tmp/design-os-generative-ui
mkdir -p ~/.gemini/skills/design-os-generative-ui
cp -R /tmp/design-os-generative-ui/skills/design-os-generative-ui/* ~/.gemini/skills/design-os-generative-ui/
rm -rf /tmp/design-os-generative-ui
```

### OpenCode, Cursor, Windsurf & Other Agent Harnesses

```bash
git clone https://github.com/jangtrinh/design-os-generative-ui.git /tmp/design-os-generative-ui
mkdir -p ~/.agents/skills/design-os-generative-ui
cp -R /tmp/design-os-generative-ui/skills/design-os-generative-ui/* ~/.agents/skills/design-os-generative-ui/
rm -rf /tmp/design-os-generative-ui
```

<details>
<summary>Verify or uninstall</summary>

**Verify installation:**

```bash
python3 scripts/self_check.py
```

Run it in a clone of this repository. Or run `/doctor` inside Claude Code or Codex to inspect the installed skill and manifests.

**Uninstall:**

```bash
rm -rf ~/.claude/skills/design-os-generative-ui ~/.codex/skills/design-os-generative-ui ~/.gemini/skills/design-os-generative-ui ~/.agents/skills/design-os-generative-ui
```

</details>

**Then ask in plain words:**

```text
Add a revenue screen with design-os-generative-ui. Compose it with localOnly and fill it from our orders API.
```

```text
Add a "shipment" widget to our design-os-generative-ui catalog, with a Zod schema and a sample.
```

```text
Review how we handle design-os-generative-ui action events. Check that every action id and permission is verified on the server.
```

[`docs/cookbook.md`](docs/cookbook.md) has the code behind these.

---

## Work on this repository

| Command | What it does |
| :--- | :--- |
| `npm install` | Installs the tools and builds `dist/` |
| `npm test` | Runs every test offline |
| `python3 scripts/self_check.py` | Checks the manifests, the skill, the build and the policy files |
| `npm run dev:playground` | Opens a page at `http://localhost:3300` where you can try prompts |
| `npm run test:demo` | Times ten prompts on the real layers. **Calls the paid TypeSafe API if `TYPESAFE_API_KEY` is set** |
| `/doctor` | The same checks from Claude Code or Codex, without changing files |

---

## File structure

```text
design-os-generative-ui/
├── src/
│   ├── engine/                     # DesignOSComposer, the Laya and TypeSafe adapters, action events
│   ├── catalog/                    # The ten widgets, their Zod schemas and sample props
│   └── renderer/                   # DesignOSRenderer and the error box
├── dist/                           # Committed build, so a GitHub install works as is
├── tests/                          # Offline tests
├── playground/                     # Local page for trying prompts
├── skills/design-os-generative-ui/ # The agent skill
├── commands/, prompts/             # /doctor for Claude Code and Codex
├── scripts/self_check.py           # Repository check
├── docs/                           # Project page, cookbook and llms.txt
└── .claude-plugin/, .codex-plugin/, .factory-plugin/, .agents/   # Plugin manifests
```

---

## Limits

- **Sample data by default.** See [Replace the sample data](#replace-the-sample-data).
- **Vietnamese first.** Fixed labels inside the widgets, the sample text and most keywords in the built-in rules are Vietnamese. English prompts match a few words, such as "dashboard", "landing", "chart" and "table". For other wording, run Laya or use a key.
- **Rough keyword rules.** They look for words and ignore negation, so "no errors today" in Vietnamese still adds an alert.
- **Changing `layout` rebuilds the widgets.** Text typed into a table's search box survives new data, but not a new layout.
- **`localOnly` refuses other machines on your network**, not only the internet.
- **Zod 3 only.**

### When not to use it

- You want a model to write free-form HTML, code or drawings. This library only arranges widgets from a catalog.
- A static marketing page: use `design-os-github-page`.
- A native iOS or macOS app: use `design-os-apple`.
- PDFs made on a server: use `design-os-origami`.

---

## DESIGN:OS Ecosystem

`design-os-generative-ui` is one of the 13 source-available engines in the **`DESIGN:OS`** ecosystem:

| Engine | Live Docs | Repository | Layer |
| :--- | :--- | :--- | :--- |
| **DESIGN:OS CLI** | [jangtrinh.github.io/design-os](https://jangtrinh.github.io/design-os/) | [`jangtrinh/design-os`](https://github.com/jangtrinh/design-os) | `cli` |
| **Knowledge Builder** | [jangtrinh.github.io/design-os-knowledge-builder](https://jangtrinh.github.io/design-os-knowledge-builder/) | [`jangtrinh/design-os-knowledge-builder`](https://github.com/jangtrinh/design-os-knowledge-builder) | `compiler` |
| **Figma Plugin & CLI** | [jangtrinh.github.io/design-os-figma-plugin](https://jangtrinh.github.io/design-os-figma-plugin/) | [`jangtrinh/design-os-figma-plugin`](https://github.com/jangtrinh/design-os-figma-plugin) | `plugin` |
| **SVG Animation Engine** | [jangtrinh.github.io/design-os-svg-animation](https://jangtrinh.github.io/design-os-svg-animation/) | [`jangtrinh/design-os-svg-animation`](https://github.com/jangtrinh/design-os-svg-animation) | `engine` |
| **3D Blender Agent** | [jangtrinh.github.io/design-os-3d-blender](https://jangtrinh.github.io/design-os-3d-blender/) | [`jangtrinh/design-os-3d-blender`](https://github.com/jangtrinh/design-os-3d-blender) | `3d / cad` |
| **OPAH ONE Drone** | [jangtrinh.github.io/design-os-drone-showcase](https://jangtrinh.github.io/design-os-drone-showcase/) | [`jangtrinh/design-os-drone-showcase`](https://github.com/jangtrinh/design-os-drone-showcase) | `hardware` |
| **GitHub Pages Engine** | [jangtrinh.github.io/design-os-github-page](https://jangtrinh.github.io/design-os-github-page/) | [`jangtrinh/design-os-github-page`](https://github.com/jangtrinh/design-os-github-page) | `pages` |
| **Apple Design OS** | [jangtrinh.github.io/design-os-apple](https://jangtrinh.github.io/design-os-apple/) | [`jangtrinh/design-os-apple`](https://github.com/jangtrinh/design-os-apple) | `swiftui` |
| **Agent Teacher** | [jangtrinh.github.io/design-os-pedagogy](https://jangtrinh.github.io/design-os-pedagogy/) | [`jangtrinh/design-os-pedagogy`](https://github.com/jangtrinh/design-os-pedagogy) | `pedagogy` |
| **Origami CAD** | [jangtrinh.github.io/design-os-origami](https://jangtrinh.github.io/design-os-origami/) | [`jangtrinh/design-os-origami`](https://github.com/jangtrinh/design-os-origami) | `packaging` |
| **Voice UX Architecture** | [jangtrinh.github.io/design-os-voice-ux](https://jangtrinh.github.io/design-os-voice-ux/) | [`jangtrinh/design-os-voice-ux`](https://github.com/jangtrinh/design-os-voice-ux) | `voice-ai` |
| **Code2Flow** | [jangtrinh.github.io/design-os-code2flow](https://jangtrinh.github.io/design-os-code2flow/) | [`jangtrinh/design-os-code2flow`](https://github.com/jangtrinh/design-os-code2flow) | `ast / audit` |
| **Generative UI** | [jangtrinh.github.io/design-os-generative-ui](https://jangtrinh.github.io/design-os-generative-ui/) | [`jangtrinh/design-os-generative-ui`](https://github.com/jangtrinh/design-os-generative-ui) | `runtime` |

---

## Author

Built by [Jang Trịnh](https://www.jang.work/?utm_source=github&utm_medium=readme&utm_campaign=design-os-generative-ui). More projects, case studies and writing at [jang.work](https://www.jang.work/?utm_source=github&utm_medium=readme&utm_campaign=design-os-generative-ui).

## Contributing, Governance & License

- **Contributing**: See [`CONTRIBUTING.md`](CONTRIBUTING.md) for pull request guidelines and verification gates (`python3 scripts/self_check.py`).
- **Code of Conduct**: Governed by [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- **Security & Privacy**: No analytics. Prompts can reach a cloud API if you set a key: see [`PRIVACY.md`](PRIVACY.md) and [`SECURITY.md`](SECURITY.md).
- **Changelog & LLM Index**: Track releases in [`CHANGELOG.md`](CHANGELOG.md) and machine-readable index in [`llms.txt`](llms.txt).
- **License**: [PolyForm Shield 1.0.0](LICENSE) © [Jang Trinh](https://github.com/jangtrinh). Free to use and modify, including for paid client work; you may not resell it or build a competing product from it.

---

If `design-os-generative-ui` saves you time, a star on GitHub helps other engineers and AI agents find it.

<p align="left">
  <a href="https://buymeacoffee.com/jangtrinh">
    <img src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Buy Me a Coffee">
  </a>
</p>
