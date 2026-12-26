# Contributing to `design-os-generative-ui`

Thank you for contributing to **DESIGN:OS Generative UI** (`DESIGN:OS`).

## Verification Gate Before Submitting a PR

Every pull request must pass the local self-check and repository test suite before merge:

```bash
npm ci
npm run build          # commit dist/ when src/ changed
npm test
python3 scripts/self_check.py
```

## Guidelines

1. **No new network calls**: `compose()` may call `localEndpoint` and TypeSafe, as [`PRIVACY.md`](PRIVACY.md) describes. Do not add other calls, analytics, or unpinned runtime dependencies. `localOnly` must stay on this machine.
2. **Progressive Context Disclosure**: Keep `skills/design-os-generative-ui/SKILL.md` concise (~150 lines) and place detailed recipes in `docs/cookbook.md`.
3. **Conventional Commits**: Use `feat:`, `fix:`, `docs:`, or `chore:` commit prefixes.
