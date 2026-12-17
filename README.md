# indie-creator-skills

Agent Skills for indie creators and indie game developers who work with coding
agents (Codex, Claude, and other SKILL.md-compatible tools): battle-tested
checklists and decision criteria for shipping games, videos, and serialised
fiction across many platforms — plus a zero-dependency validator that checks
the skills themselves and tests that their descriptions actually trigger on
the right requests.

The skills distil generic method from real multi-platform publishing work:
portal submissions, cloud-save QA, creator incentive campaigns, caption
quality, novel continuity, and asset bookkeeping. No accounts, no metrics, no
platform internals — just the reusable process.

## Skills

| Skill | Use it when |
|---|---|
| [html5-portal-submission](skills/html5-portal-submission/SKILL.md) | Preparing an HTML5 game build for portal review: package, external requests, save reload, ad timing, cover media, rejection post-mortems |
| [game-save-qa](skills/game-save-qa/SKILL.md) | Designing/testing save merging and cloud sync so spending currency never rolls back progress |
| [creator-activity-ledger](skills/creator-activity-ledger/SKILL.md) | Tracking creator incentive campaigns, thresholds, deadlines, and payout structures before planning content |
| [caption-quality](skills/caption-quality/SKILL.md) | Checking subtitle reading speed (EN/CJK), line width, flash captions, and overlaps before publishing short video |
| [novel-continuity](skills/novel-continuity/SKILL.md) | Keeping character stats, balances, and levels consistent across web-novel chapters |
| [asset-ledger](skills/asset-ledger/SKILL.md) | Registering games, accounts, works, and platform balances in one ledger with a weekly review |

Each skill states when to use it, a step checklist, criteria and thresholds,
common pitfalls, and acceptance criteria. Some include reference templates or
small zero-dependency scripts (for example a package audit for game builds).

## Install

Copy the skill folders you want into your agent's skills directory:

```bash
git clone https://github.com/cy3329520/indie-creator-skills.git
# Codex
cp -r indie-creator-skills/skills/* ~/.codex/skills/
# Claude Code
cp -r indie-creator-skills/skills/* ~/.claude/skills/
```

For other agents, copy into whatever skills directory your tool documents, or
point the agent at a `SKILL.md` directly. Skills are plain markdown; nothing
here runs code on install. The one bundled script
(`html5-portal-submission/scripts/package-audit.mjs`) only runs when you or
your agent invoke it explicitly.

## Validate the pack

```bash
npm test        # unit tests: validator, broken fixtures, trigger accuracy
npm run check   # validate all skills + run trigger tests with a full report
```

`tools/skillcheck.mjs` (zero dependencies, Node 18+) checks frontmatter
(including unknown-field typos), name/directory consistency and the 64-char
name limit, description trigger wording, near-duplicate descriptions that
would collide at routing time, required sections, and internal links. It
then scores sample user requests
(`tools/triggers.json`, at least 3 positives per skill plus shared negatives)
against skill descriptions to prove each skill triggers on its own requests
and not on unrelated ones. Add `--json` for a machine-readable report
(exit codes unchanged) to wire it into CI.

## Principles

- **Generic method only.** No real account names, balances, earnings, private
  paths, or platform-backend details ever belong in a skill.
- **Official channels, human confirmation.** Account actions, submissions,
  and declarations go through official paths with a human confirming;
  nothing here automates around platform rules.
- **Honest declarations.** AI-generated content is declared where platforms
  ask. These skills optimise quality and process, not concealment.

## Limitations

- Thresholds (caption CPS, campaign reachability, ad cooldowns) are starting
  points from practice, not platform guarantees; always re-read current
  official rules before submitting.
- Trigger matching in `skillcheck` is keyword scoring — a smoke test for
  description quality, not a model of how any specific agent routes skills.

## Roadmap

- More skills from the same workflow family (cover-art specs, release notes,
  store-page copy checks) as they prove out in daily use.
- Optional per-skill example conversations.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) — especially the de-identification
rules. New skills must pass `npm test` and `npm run check`, including trigger
cases.

## License

MIT — see [LICENSE](LICENSE).
