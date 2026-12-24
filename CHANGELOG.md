# Changelog

## Unreleased

- skillcheck strips YAML inline comments from plain frontmatter scalars
  (`name: my-skill # dir name` previously read the comment into the name
  and failed validation); `#` inside quotes or without a preceding
  space is kept.

- skillcheck frontmatter parsing now tolerates a UTF-8 BOM and trailing
  spaces/tabs on the `---` delimiters instead of reporting a well-formed
  SKILL.md as malformed.

- skillcheck now parses YAML block scalars (`description: >` / `|`,
  with `-`/`+` chomping) instead of reading the value as a literal
  `>`/`|`, and flags duplicate frontmatter fields.
- `tools/skillcheck.mjs --json`: machine-readable report for CI
  (skills, problems, trigger results; exit codes unchanged).
- skillcheck now also flags unknown frontmatter fields (typo guard),
  names over the 64-char spec limit, and near-duplicate descriptions
  (token similarity ≥ 0.5) that would collide at routing time.

## 0.1.0 — 2026-12-17

- Initial release: six skills (html5-portal-submission, game-save-qa,
  creator-activity-ledger, caption-quality, novel-continuity, asset-ledger)
  with reference templates and a package-audit script.
- `tools/skillcheck.mjs`: zero-dependency validator (frontmatter, naming,
  description triggers, required sections, internal links) plus keyword
  trigger tests (3 positives per skill, shared negatives).
- CI on Node 18/20/22 running tests and skillcheck.
