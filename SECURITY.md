# Security Policy (`design-os-generative-ui`)

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `0.1.x` / `main` | Yes |

## Security Model

- A spec is JSON. The renderer checks each widget's props with Zod and lets React print text as text. It never runs code or inserts HTML from a spec.
- A prompt can leave the machine when `TYPESAFE_API_KEY` is set and `localOnly` is off. [`PRIVACY.md`](PRIVACY.md) lists the cases.
- An action event is a request, not an approval. Your app must look up the action `id` in its own list and check the user's permission, on the server too, before it acts.
- Diagnostic commands (`/doctor` and `python3 scripts/self_check.py`) are strictly read-only verification checks.

## Reporting a Vulnerability

Please report suspected vulnerabilities via [GitHub Security Advisories](https://github.com/jangtrinh/design-os-generative-ui/security/advisories/new) rather than public issues. We acknowledge reports within 48 hours.
