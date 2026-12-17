# Changelog

## 0.1.0 — 2026-12-17

- Initial release: six skills (html5-portal-submission, game-save-qa,
  creator-activity-ledger, caption-quality, novel-continuity, asset-ledger)
  with reference templates and a package-audit script.
- `tools/skillcheck.mjs`: zero-dependency validator (frontmatter, naming,
  description triggers, required sections, internal links) plus keyword
  trigger tests (3 positives per skill, shared negatives).
- CI on Node 18/20/22 running tests and skillcheck.
