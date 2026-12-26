#!/usr/bin/env python3
"""self_check.py — Deterministic offline self-check for design-os-generative-ui."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

REQUIRED_JSON = (
    "package.json",
    ".claude-plugin/plugin.json",
    ".claude-plugin/marketplace.json",
    ".codex-plugin/plugin.json",
    ".agents/plugins/marketplace.json",
    ".factory-plugin/plugin.json",
    ".factory-plugin/marketplace.json",
)

REQUIRED_FILES = (
    "README.md",
    "LICENSE",
    "PRIVACY.md",
    "SECURITY.md",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "CHANGELOG.md",
    "llms.txt",
    "docs/cookbook.md",
    "commands/doctor.md",
    "prompts/doctor.md",
)


BLOCK_MARKERS = {">", "|", ">-", "|-", ">+", "|+"}


def frontmatter(text: str) -> dict[str, str]:
    """Top-level keys of a SKILL.md header, block text included. Empty when there is no closed header."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---" or "---" not in (line.strip() for line in lines[1:]):
        return {}
    fields: dict[str, str] = {}
    key = ""
    for line in lines[1:]:
        if line.strip() == "---":
            break
        if line[:1].isspace():
            fields[key] = f"{fields.get(key, '')} {line.strip()}".strip()
        elif ":" in line:
            key, value = (part.strip() for part in line.split(":", 1))
            fields[key] = "" if value in BLOCK_MARKERS else value.strip("\"'")
    return fields


def check_skill(path: Path) -> list[str]:
    rel = path.relative_to(ROOT)
    fields = frontmatter(path.read_text(encoding="utf-8"))
    if not fields:
        return [f"{rel} is empty or has no frontmatter, so agents cannot load it"]
    issues = []
    if fields.get("name") != path.parent.name:
        issues.append(f"{rel}: name must be '{path.parent.name}', found '{fields.get('name', '')}'")
    if not fields.get("description"):
        issues.append(f"{rel}: description is missing")
    return issues


def entry_files(node: object) -> set[str]:
    """Every file named under `main`, `types` or `exports`, at any depth."""
    if isinstance(node, str):
        return {node}
    if isinstance(node, dict):
        return set().union(*(entry_files(value) for value in node.values()))
    return set()


def check_entry_points(package: dict) -> list[str]:
    targets = entry_files({key: package.get(key) for key in ("main", "types", "exports")})
    if not targets:
        return ["package.json declares no entry point"]
    return [
        f"package.json points at {target.removeprefix('./')}, which is missing: run 'npm run build'"
        for target in sorted(targets)
        if "*" not in target and not (ROOT / target).is_file()
    ]


def check_versions(manifests: dict[str, dict]) -> list[str]:
    """The package owns the version. A manifest that states one must state the same."""
    expected = manifests.get("package.json", {}).get("version")
    return [
        f"{rel} says version {data['version']}, package.json says {expected}"
        for rel, data in manifests.items()
        if "version" in data and data["version"] != expected
    ]


def main() -> int:
    issues: list[str] = []
    manifests: dict[str, dict] = {}
    for rel in REQUIRED_JSON:
        p = ROOT / rel
        if not p.is_file():
            issues.append(f"missing JSON manifest: {rel}")
            continue
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
            if not isinstance(data, dict):
                issues.append(f"manifest is not a JSON object: {rel}")
                continue
            manifests[rel] = data
            if rel == "package.json":
                issues.extend(check_entry_points(data))
        except Exception as exc:
            issues.append(f"invalid JSON in {rel}: {exc}")

    if "package.json" in manifests:
        issues.extend(check_versions(manifests))

    for rel in REQUIRED_FILES:
        p = ROOT / rel
        if not p.is_file() or p.stat().st_size == 0:
            issues.append(f"missing or empty required file: {rel}")

    skills = list((ROOT / "skills").glob("*/SKILL.md")) if (ROOT / "skills").is_dir() else []
    if not skills:
        issues.append("missing skills/<slug>/SKILL.md")
    for skill in sorted(skills):
        issues.extend(check_skill(skill))

    if issues:
        for item in issues:
            print(f"FAIL: {item}", file=sys.stderr)
        return 1

    print("ok: design-os-generative-ui self-check passed (design-os-generative-ui)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
