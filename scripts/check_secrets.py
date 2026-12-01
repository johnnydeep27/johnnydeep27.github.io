"""Scan portfolio source and generated output for common secret formats."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERNS = {
    "private key": re.compile(r"-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----"),
    "AWS access key": re.compile(r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
    "GitHub token": re.compile(r"\b(?:gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,})\b"),
    "npm token": re.compile(r"\bnpm_[a-zA-Z0-9]{36}\b"),
    "Stripe live secret": re.compile(r"\bsk_live_[a-zA-Z0-9]{16,}\b"),
}
FOLDERS = (
    "src", "public", "dist", "tests", ".github", "docs", "scripts",
    ".review/local-preview-dist", ".review/production-dist", ".review/netlify-dist",
)
TEXT_SUFFIXES = {
    ".astro", ".cjs", ".css", ".html", ".js", ".json", ".md", ".mjs",
    ".py", ".svg", ".ts", ".txt", ".xml", ".yaml", ".yml",
}


def main():
    files = list(ROOT.glob("*.*"))
    for folder in FOLDERS:
        files.extend((ROOT / folder).rglob("*"))

    findings = 0
    checked = 0
    for path in sorted(set(files)):
        if not path.is_file() or path.suffix not in TEXT_SUFFIXES:
            continue
        checked += 1
        for line_number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
            for label, pattern in PATTERNS.items():
                if pattern.search(line):
                    print(f"{path.relative_to(ROOT)}:{line_number}: possible {label}", file=sys.stderr)
                    findings += 1
    print(f"Checked {checked} text files for common secret formats. Findings: {findings}.")
    return bool(findings)


if __name__ == "__main__":
    sys.exit(main())
