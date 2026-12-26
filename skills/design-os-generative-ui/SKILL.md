---
name: design-os-generative-ui
description: "Use when an app uses, or should use, the design-os-generative-ui React package: composing a screen from a prompt with DesignOSComposer, rendering a UISpec with DesignOSRenderer, replacing sample data, adding a catalog widget, or handling action events."
---

# DESIGN:OS Generative UI (`design-os-generative-ui`)

A React library. `DesignOSComposer` turns a prompt into a JSON spec made of catalog widgets. `DesignOSRenderer` checks each widget's props with Zod and renders it. It does not stream or accept HTML.

## When to use

- Add a screen that is composed from a user's prompt.
- Render a `UISpec` that your own code or model produced.
- Fill a composed spec with real data.
- Add or change a widget in the catalog.
- Handle, or review, the action events that widgets send.

Do not use it to build free-form HTML widgets, static marketing pages (`design-os-github-page`), SwiftUI apps (`design-os-apple`) or PDFs (`design-os-origami`).

## Rules

1. **Never leave sample data on screen.** `compose()` fills widgets with invented figures and orders. Replace the whole `props` object by widget `id`, and drop widgets without real data. Do not spread the old props.
2. **Ask before a prompt may leave the machine.** With `TYPESAFE_API_KEY` set, `compose()` can send the prompt and the catalog descriptions to `api.typesafe.ai`, a paid API. Use `localOnly: true` unless the user chose the cloud.
3. **Never trust an action event.** Look up the action `id` in the app's own list and check the user's permission on the server. `label`, `blastRadius` and `requiredPermission` come from the spec and are not enforced.
4. **Pass every required prop.** The renderer does not fill gaps from `defaultProps`. A missing field shows an error box that names it. Pass optional text fields too: a metric card without `period` says "so với tháng trước" (compared with last month).
5. **Use only names the package exports.** Read `node_modules/design-os-generative-ui/dist/index.d.ts` when unsure.

## Workflow

1. Check that the app uses React 18 or 19 and Tailwind CSS. Install with `npm install github:jangtrinh/design-os-generative-ui`.
2. Make Tailwind scan the package. Tailwind 4: `@source "../node_modules/design-os-generative-ui/dist";` in the main CSS file. Tailwind 3: add `"./node_modules/design-os-generative-ui/dist/**/*.js"` to `content`.
3. Compose on the server, replace the props, and render on the client:

```tsx
"use client";

import { DesignOSRenderer, type UISpec } from "design-os-generative-ui";

type Props = { spec: UISpec; real: Record<string, Record<string, unknown>> };

export function Screen({ spec, real }: Props) {
  const components = spec.components.filter((w) => w.id in real).map((w) => ({ ...w, props: real[w.id] }));
  return <DesignOSRenderer spec={{ ...spec, components }} onError={(err) => console.error(err)} />;
}
```

4. For a custom widget, add an entry to a `CatalogRegistry` with a Zod 3 schema. Pass the same catalog to `new DesignOSComposer(options, catalog)` and to `<DesignOSRenderer catalog={catalog} />`.
5. Verify in the browser: no error box, no sample figure such as "$54,120", and working search and action buttons.

Dashboard ids are `metric-1`, `metric-2`, `metric-3`, `chart-main` and `table-main`. The [cookbook](https://github.com/jangtrinh/design-os-generative-ui/blob/main/docs/cookbook.md) lists the rest and has more samples.

## Good to know

- Without a Laya server and without a key, built-in keyword rules choose the widgets. They mostly know Vietnamese words.
- Labels inside the widgets are Vietnamese.
- Widgets follow Tailwind's `dark:` classes but do not paint the page. The app sets the page background.
- Action buttons in the alert, hero, pricing and call-to-action widgets have no handler. Only `swarm_mission_control` sends events; listen with `listenDesignOSActions`.
- To check a clone of the library itself, run `npm test` and `python3 scripts/self_check.py` there.
