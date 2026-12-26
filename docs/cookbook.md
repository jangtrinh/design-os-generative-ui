# `design-os-generative-ui` cookbook

Recipes for **DESIGN:OS Generative UI**. Start with the [README](https://github.com/jangtrinh/design-os-generative-ui#readme) for setup. `compose()` returns sample figures in every recipe, so replace them before you show the screen to anyone.

---

## 1. Know which ids to fill

`compose()` uses fixed ids. Key your real data by them.

| Prompt is about | Ids in the spec | Layout |
| :--- | :--- | :--- |
| Figures, revenue, a dashboard | `metric-1`, `metric-2`, `metric-3`, `chart-main`, `table-main` | `dashboard` |
| A landing page | `hero-main`, `features-main`, `cta-bottom`, and `pricing-main` when prices are mentioned | `hero-first` |
| A board, a swarm of agents, or your own widget | `widget-<widget id>`, for example `widget-kanban_board` | Varies |
| One table, one feature grid or one price list | `comp-primary` | Varies |
| An error or a warning, with any of the above | `alert-top`, before the others | Same as above |

## 2. Fill a dashboard from your API

```ts
import type { UISpec } from "design-os-generative-ui";

type Sales = { total: string; change: string; days: { label: string; value: number }[] };

export function fillDashboard(spec: UISpec, sales: Sales): UISpec {
  const real: Record<string, Record<string, unknown>> = {
    "metric-1": { title: "Revenue", value: sales.total, change: sales.change, period: "vs last week" },
    "chart-main": { title: "Revenue by day", dataPoints: sales.days },
  };
  return {
    ...spec,
    title: "Sales",
    components: spec.components.filter((w) => w.id in real).map((w) => ({ ...w, props: real[w.id] })),
  };
}
```

Widgets without real data are dropped, so no sample figure is left on screen.

## 3. Write a spec by hand

You do not need `compose()` to use the renderer. A spec from your own code, or from your own model, works the same way:

```tsx
import { DesignOSRenderer, UISpecSchema } from "design-os-generative-ui";

export function FromJson({ json }: { json: string }) {
  const parsed = UISpecSchema.safeParse(JSON.parse(json));
  if (!parsed.success) return <p role="alert">This screen could not be read.</p>;
  return <DesignOSRenderer spec={parsed.data} />;
}
```

## 4. See which layer answered

```ts
import { DesignOSComposer } from "design-os-generative-ui";

export async function explain(prompt: string) {
  const { telemetry } = await new DesignOSComposer({ localOnly: true }).compose(prompt);
  return `${telemetry.engine} chose ${telemetry.selectedComponents.join(", ")} in ${telemetry.latencyMs} ms`;
}
```

`engine` is `laya-mlx`, `jev-cloud` or `deterministic`. With `localOnly` it is never `jev-cloud`.

## 5. Handle an action safely

The event tells you which button was pressed. It does not prove that the user may do it. Send only the `id` to your server and decide there:

```ts
type User = { can(permission: string): boolean };

const actions = new Map([
  ["pause_swarm", { permission: "swarm:pause", run: async () => {} }],
  ["inspect_diff", { permission: "swarm:read", run: async () => {} }],
]);

export async function runAction(id: string, user: User) {
  const action = actions.get(id);
  if (!action) throw new Error("Unknown action");
  if (!user.can(action.permission)) throw new Error("Not allowed");
  await action.run();
}
```

---

## Prompts for your coding agent

> "Add a revenue screen with design-os-generative-ui. Compose it with localOnly and fill it from our orders API."

> "Add a shipment widget to our design-os-generative-ui catalog, with a Zod schema and a sample."

> "Review how we handle design-os-generative-ui action events. Check that every action id and permission is verified on the server."
