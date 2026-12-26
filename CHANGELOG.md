# Changelog (`design-os-generative-ui`)

All notable changes to `design-os-generative-ui` are documented in this file.

## [Unreleased]

### Changed
- **Breaking:** the renderer no longer completes a partial spec from the catalog's `defaultProps`. A missing required field shows the validation box, which names the field. Pass the fields yourself, or spread `meta.defaultProps` into `props` to keep the sample content.
- **Breaking:** with `localOnly`, `compose()` throws when `localEndpoint` is not `localhost`, `127.x.x.x` or `[::1]`, and redirects are refused.
- **Breaking:** an action that does not state its `blastRadius` counts as `critical` instead of `low`, in the schema, on its button, in the event and in the spec. State the level on each action.
- `onError` runs after render instead of during it, so it can be a state setter. It now also reports unknown component types, malformed specs and components that throw.
- `localEndpoint` per call, and `forceCloud`, `localTimeoutMs` and `cloudTimeoutMs` in the constructor, now take effect.

### Fixed
- A component that throws, or a spec with the wrong shape, no longer unmounts the host page.
- Components that share an id no longer leave stale cards behind after an update.
- The same holds for repeated ids inside a table, a board or the agent widget.
- A React server component can import the package. The renderer is a client component.
- `TrendChart` handles very long series and extreme values.
- An engine reply outside the catalog or the layout list is refused, and the next layer decides.
- `scripts/self_check.py` fails on a broken Claude manifest, skill or build, and on a manifest whose version is not the package version.
- The README, skill, manifests and project page described streaming features and speeds that the library never had. They now describe what it does.
- `PRIVACY.md` says when a prompt goes to the TypeSafe API. The default has not changed.

### Added
- `npm test`, which runs offline, and a CI workflow.

## [0.1.0] - 2026-10-14

The plugin manifests called this version 1.0.0. They now follow `package.json`.

### Added
- Standardized **AI-Ready Repository Delivery Package** (`.claude-plugin`, `.codex-plugin`, `.agents/plugins`, `.factory-plugin`).
- Added `/doctor` diagnostic command (`commands/doctor.md`, `prompts/doctor.md`) and offline `scripts/self_check.py`.
- Added 12-Section Editorial `README.md`, `PRIVACY.md`, `docs/cookbook.md`, and 13-engine `DESIGN:OS` ecosystem cross-links.
