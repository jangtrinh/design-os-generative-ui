# Privacy Policy (`design-os-generative-ui`)

`design-os-generative-ui` collects no analytics and has no usage tracking. It can send your prompt to another machine in the cases below. Set `localOnly: true` to rule them out.

## What `compose()` sends, and where

`DesignOSComposer.compose(prompt)` asks up to three layers, in this order:

| Layer | Where it runs | When it is asked |
| :--- | :--- | :--- |
| Laya | `localEndpoint`, by default `http://127.0.0.1:8000/predict` | Always, unless `forceCloud` is set |
| TypeSafe JEV | `https://api.typesafe.ai` | Only when `TYPESAFE_API_KEY` is set in the process, `localOnly` is off, and Laya gave no usable answer |
| Built-in rules | Inside your process | When neither layer above gave a usable answer |

**If `TYPESAFE_API_KEY` is set and no Laya server is running, every prompt goes to `api.typesafe.ai`.** The same happens when Laya times out, returns an error, is not confident enough, or names a widget outside your catalog, and when `forceCloud` is set.

A request to Laya or to TypeSafe carries:

- the full text of the prompt;
- the id, the name and the `system1Criteria` text of every widget in the catalog you pass, including your own widgets.

It does not carry the composed spec, your data, or anything the user types into a rendered widget.

If you point `localEndpoint` at another machine, the prompt goes to that machine.

## `localOnly`

```ts
import { DesignOSComposer } from "design-os-generative-ui";

const composer = new DesignOSComposer({ localOnly: true });
```

With `localOnly`, `compose()` never calls the cloud, even when a key is set or `forceCloud` is on. It accepts only a `localhost`, `127.x.x.x` or `[::1]` address, throws before sending anything if `localEndpoint` is a different one, and refuses redirects. It is off by default.

## Everything else

- The `telemetry` object that `compose()` returns stays in your process. It describes one call: engine, latency, confidence and chosen widgets.
- The renderer makes no network calls. A custom widget can, if you write one that does.
- `scripts/self_check.py` and `/doctor` read local files and send nothing.
- `npm test` runs offline. `npm run test:demo` measures the real layers, so it calls TypeSafe when a key is set.
- The playground page loads Tailwind and fonts from public CDNs. The project website loads fonts, badges and a donation button from third parties.

## Contact

For privacy or security questions, see [`SECURITY.md`](SECURITY.md) or open an issue on [`jangtrinh/design-os-generative-ui`](https://github.com/jangtrinh/design-os-generative-ui).
