---
name: novel-continuity
description: "Use when checking long-form fiction or web novel continuity across chapters, tracking character stats, currency balances, levels and inventory numbers, detecting value regressions or unexplained jumps, or maintaining a story state ledger. 触发：小说连贯性、数值账本、章节数值对不上、网文续写检查。"
---

# Novel Continuity（网文数值账本）

## When to use

- A serialised novel runs for dozens or hundreds of chapters and numbers (balance, stats, level, item counts) must stay consistent.
- Readers point out that a balance, stat, or level went backwards or jumped without explanation.
- Multiple writers — or a writer plus an AI assistant — produce chapters against shared story state.

## Steps

1. **Declare the tracked fields** in a config: field name, aliases as written in prose, and type:
   - *Monotonic* — level, total experience, lifetime kills: must never decrease.
   - *Balance* — money, points: may decrease, but large jumps need an in-story cause.
   - *Count* — inventory items, party members: changes should match narrated gains/losses.
   See [references/field-config.md](references/field-config.md) for a config example.
2. **Extract every mention per chapter** with value, chapter, and surrounding sentence. Parse the number formats your prose actually uses: Arabic numerals, thousand separators, magnitude units （万/亿）, and written-out numerals if your style uses them.
3. **Build the timeline** per field and flag:
   - monotonic regression (value lower than a previous chapter),
   - balance jump beyond a configured threshold with no matching narrated transaction,
   - same-chapter contradictions (two different values for one field),
   - fields not mentioned for many chapters (readers forget; so do writers).
4. **Handle flashbacks and hypotheticals.** Mentions inside memories, dreams, simulations, or "what if" passages describe other times — mark them (chapter tags or inline markers) and exclude them from the main timeline, or they will false-alarm every regression check.
5. **Reconcile before publishing the next chapter.** Update the ledger from the chapter you just wrote, resolve flags by fixing prose or recording the in-story cause, and only then draft the next chapter against the updated state.
6. **Keep a state snapshot at chapter end** — the canonical values the next chapter must start from. When drafting with an AI assistant, hand it the snapshot and the field rules, and check its output against the ledger before publishing.

## Criteria and thresholds

- Zero unresolved monotonic regressions in published chapters.
- Every balance jump above the configured threshold has a recorded in-story cause.
- Same-chapter contradictions resolved before publication, not after reader complaints.
- The end-of-chapter snapshot exists for the latest chapter and matches the prose.

## Common pitfalls

- **Tracking from memory** — after thirty chapters nobody remembers whether the balance was 720k or 770k; the ledger must be written, not remembered.
- **Flashback false alarms** — unmarked memory passages make regression checks cry wolf until you ignore them entirely.
- **Unit slips** — 72万 vs 720,000 vs 72,0000: normalise units at extraction time.
- **Only checking the protagonist** — side characters' levels, faction resources, and countdown timers contradict just as visibly.
- **Fixing prose without updating the ledger** — the next check re-flags a solved problem, or worse, reintroduces it.

## Acceptance criteria

- [ ] Tracked fields declared with aliases and types.
- [ ] Timeline extracted for all published chapters; flags reviewed.
- [ ] Regressions and unexplained jumps resolved or explained in-story.
- [ ] Flashback/hypothetical mentions marked and excluded.
- [ ] Latest chapter-end snapshot recorded and used as the next chapter's starting state.
