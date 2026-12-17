# Ledger format

Markdown table, spreadsheet, or local app — the fields matter, not the tool.

## Assets

| Name | Type | Platform | Status | Link | Registered | Next action |
|---|---|---|---|---|---|---|
| Example Game | game | portal-a | published | (public link) | 2026-01-15 | update cover art |
| Example Novel | novel | platform-b | in-review | (public link) | 2026-02-01 | parked — revisit next quarter |

Types: `game`, `video`, `novel`, `tool`, `account`, `website`.
Statuses: `draft`, `in-review`, `published`, `paused`, `archived`.

## Balances

| Platform | Currency | Balance | Payout threshold | Last verified |
|---|---|---|---|---|
| portal-a | USD | 0.00 | 100 | 2026-02-01 |

Rules: never sum across currencies; every balance carries a last-verified date; no passwords, tokens, or recovery codes anywhere in the ledger.
