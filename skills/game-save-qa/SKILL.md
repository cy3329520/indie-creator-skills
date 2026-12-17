---
name: game-save-qa
description: "Use when designing or testing game save merging, cloud save sync, local versus cloud save conflicts, progress rollback after spending currency, save schema migration, or QA of reload and restore behaviour. 触发：存档合并、云存档冲突、进度回滚、存档QA。"
---

# Game Save QA（存档合并与云存档 QA）

## When to use

- A game keeps progress in more than one place: local storage plus a platform cloud save, or multiple devices.
- Players or QA report lost progress, rolled-back currency, or achievements disappearing after reload.
- You are adding a save schema version, a new currency, or a deletion/reset feature.

## Steps

1. **Inventory every saved field** and classify it before writing merge code:
   - *Monotonic progress* — highest level, best score, total wins: merge by maximum.
   - *Earned/spent counters* — currency earned and currency spent as separate per-device counters; balance = earned − spent. Never merge a bare balance by maximum (that resurrects spent money) or by "newer file wins" (that erases the other device).
   - *Unlock sets* — achievements, levels unlocked, items owned: merge by set union.
   - *Settings* — volume, language: last-writer-wins with a logical clock plus device id as tiebreak, not wall-clock time alone.
   - *Event logs* — history entries with stable ids: union by id, deterministic sort, optional cap.
2. **Ban aggregate-score merging.** Picking the "better" save by a total that includes spendable balance is the classic rollback bug: after a purchase the newer save scores lower, so the old save wins and progress reverts. If a field can decrease through normal play, it must not feed a monotonic comparison.
3. **Model deletion explicitly.** A union merge can never forget: if players can delete an item, reset progress, or un-favourite something, represent it with tombstones or an epoch/generation counter that both sides compare first. Decide this before launch; retrofitting deletion onto a union merge is painful.
4. **Make merge convergent.** Merging must be commutative, associative, and idempotent: order of arrival must not matter, and merging the same save twice changes nothing. Property-test this with random save triples.
5. **Sync safely.** Load both sides, merge, write back to both. If one side fails to *load*, do not overwrite it — its contents are unknown and may be newer. Save the side that loaded, report partial status, retry later.
6. **Version the schema.** Store a schema version inside the save. Migrate old saves forward on load, keep unknown fields instead of dropping them (a newer client may have written them), and never let an old build overwrite a newer schema it does not understand.
7. **Run the QA script** in [references/qa-script.md](references/qa-script.md): earn → spend → reload; fresh profile → cloud restore; two devices offline → both play → reconnect; corrupted local save; clock set backwards.

## Criteria and thresholds

- No field that decreases in normal play participates in a maximum or aggregate-score comparison.
- Merge passes commutativity/associativity/idempotence property tests on randomised saves.
- A load failure on either side never causes that side to be overwritten.
- Every schema version ever shipped has a tested migration path to current.
- Deletion/reset behaviour is defined, implemented with tombstones or epochs, and tested across devices.

## Common pitfalls

- **Balance in the merge score** — the spend-then-rollback bug described above.
- **Wall-clock last-writer-wins** — device clocks skew; a phone set an hour ahead wins every conflict. Use logical clocks with device-id tiebreak.
- **Union without tombstones** — deleted items resurrect forever.
- **Overwriting the side that failed to load** — a transient network error becomes permanent progress loss.
- **Dropping unknown fields** — an older build silently erases data written by a newer build.
- **Testing only the happy path** — conflicts happen offline, mid-write, and across versions; test those.

## Acceptance criteria

- [ ] Every saved field classified with an explicit merge rule.
- [ ] No spendable/decreasing value feeds a monotonic comparison.
- [ ] Convergent merge property tests pass.
- [ ] Load-failure and partial-sync behaviour verified.
- [ ] Schema migration from every shipped version tested.
- [ ] Deletion/reset semantics defined and cross-device tested.
- [ ] QA script executed on the release build, results recorded.
