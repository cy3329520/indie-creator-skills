# Contributing

Thanks for helping indie creators ship better. Contributions are new skills,
sharper criteria, templates, and trigger cases.

## De-identification rules (hard requirement)

Skills teach **generic method only**. Never include:

- real account names, handles, channel names, or personal identity details;
- real balances, earnings, revenue figures, or payout amounts;
- private file paths, backend/dashboard URLs, or internal links;
- credentials, tokens, or anything that identifies a specific person's setup.

Write thresholds as reusable criteria ("clear the bar at your median reads per
post"), not as one account's numbers. Pull requests containing identifying
details will be asked to generalise them before review.

## Content rules

- Account actions, submissions, and declarations: official channels with human
  confirmation only. No automation around platform rules, no fake engagement,
  no scraping against terms of service, no mass-posting to third-party
  communities.
- Declare AI-generated content honestly where platforms ask; skills must not
  teach concealment.
- Claims need a basis: thresholds and specs should say how to re-verify them
  against current official documentation.

## New skill checklist

1. Create `skills/<kebab-case-name>/SKILL.md` with frontmatter `name`
   (matching the directory) and `description` starting with a trigger
   ("Use when ..."), 80–600 characters.
2. Include the required sections: `## When to use`, `## Steps`,
   `## Criteria and thresholds`, `## Common pitfalls`,
   `## Acceptance criteria`.
3. Add at least 3 positive trigger cases for the skill in
   `tools/triggers.json`; keep shared negatives passing.
4. Optional `references/` templates or `scripts/` helpers must be
   zero-dependency and safe to run read-only.
5. Run `npm test` and `npm run check` — both must pass.
6. Update the README skill tables (EN + zh-CN) and CHANGELOG.

## Style

English first, key terms may carry Chinese annotations. Checklists over prose;
every step should be verifiable. No filler to pad length.
