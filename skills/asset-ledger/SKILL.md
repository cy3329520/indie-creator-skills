---
name: asset-ledger
description: "Use when maintaining an indie creator asset ledger across platforms, registering games, accounts, works and tools, tracking platform balances and asset status, or running a weekly portfolio review of publishing assets. 触发：资产台账、多平台资产、平台余额登记、周复盘。"
---

# Asset Ledger（多平台资产台账）

## When to use

- You ship games, videos, writing, or tools across several platforms and lose track of what exists where.
- Platform balances, review states, and links live in chat history instead of one findable place.
- A weekly review needs one honest picture of the whole portfolio.

## Steps

1. **Register at creation, not later.** The moment an asset is generated, submitted, or published — game, video series, novel, tool, account — add a ledger entry: name, type, platform, status, link, date, notes. Registration deferred is registration forgotten.
2. **Use a small status state machine** and keep it current: `draft → in-review → published → paused → archived` (adapt names, keep the count small). Status changes are ledger updates the same day they happen: rejection, approval, takedown, revival.
3. **Track balances per platform and currency.** Record current balance, currency, payout threshold, and last-verified date. Never sum across currencies into a fake total; report per-currency subtotals. A balance without a verified date is a rumour.
4. **Record the next action per asset**, or explicitly "none — parked". Parked assets are a decision; assets with no next action and no parked mark are drift.
5. **Keep secrets out of the ledger.** No passwords, tokens, private keys, or recovery codes — the ledger records *that* an account exists and where its credentials are managed, never the credentials themselves.
6. **Review weekly.** Walk the ledger: statuses still true? Balances re-verified for anything near a payout threshold? Parked assets still worth parking? Rejected/paused items that should be revived or archived? Update the ledger during the review, not after.
7. **Make it queryable.** Whether the ledger is a markdown file, spreadsheet, or local web app, you must be able to answer in seconds: everything on platform X, everything in review, everything earning, everything parked. See [references/ledger-format.md](references/ledger-format.md).

## Criteria and thresholds

- Every shipped or submitted asset has an entry created the same day.
- Every entry has a current status and either a next action or an explicit parked mark.
- Balances carry currency, payout threshold, and last-verified date; no cross-currency fake totals.
- Weekly review completed and ledger corrections applied during it.

## Common pitfalls

- **Registering only successes** — rejected and paused assets vanish from view, then get rebuilt from scratch or resubmitted blindly.
- **Stale statuses** — "in review" for two months means nobody checked; the ledger becomes fiction.
- **Balances from memory** — numbers quoted without a verified date drift from reality and mislead decisions.
- **Secrets in the ledger** — one shared screenshot leaks every account. Keep credentials in a password manager only.
- **Ledger as write-only archive** — if the weekly review does not read it, maintaining it is pure cost; tie decisions to it.

## Acceptance criteria

- [ ] All current assets registered with type, platform, status, link.
- [ ] Balances per currency with payout thresholds and verified dates.
- [ ] Every asset has a next action or parked mark.
- [ ] No credentials or secrets stored in the ledger.
- [ ] Weekly review done; corrections applied.
