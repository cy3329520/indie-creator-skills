---
name: html5-portal-submission
description: "Use when preparing an HTML5 browser game build for submission or review on a game portal, checking package size, index.html entry, external requests, save reload, ad break timing, cover art and preview media specs, or diagnosing a portal rejection. 触发：HTML5游戏送审、门户上架、拒审复盘。"
---

# HTML5 Portal Submission（HTML5 游戏门户送审）

## When to use

- A browser game build is about to be uploaded to any game portal, storefront, or publisher QA queue.
- A submission was rejected, stuck in content check, or passed QA but earns no ad impressions.
- The same build must ship to several portals with different size, SDK, and media rules.

Do not use this for native/mobile store releases, or for designing gameplay itself.

## Steps

1. **Freeze the exact build.** Record build version, commit or archive hash, and target portals. Every check below runs on the frozen artifact, never on a dev folder that keeps changing.
2. **Verify package structure.** `index.html` sits at the archive root (no wrapper folder), filenames are lowercase ASCII without spaces, no source maps, OS junk files (`.DS_Store`, `Thumbs.db`), or leftover test pages.
3. **Check size budgets.** Measure total package size, file count, and initial download before first interaction. Compare against each portal's *currently published* limits — re-read the portal's developer docs on submission day; limits change and memory goes stale.
4. **Audit external requests.** Load the build with the network panel open and the cache disabled. List every request that leaves the package: fonts, CDNs, analytics, SDK scripts. Anything not required by the portal is a rejection and offline-play risk; inline it or remove it.
5. **Test save reload like QA does.** Play, earn progress and currency, spend some currency, reload, and confirm progress *and* the post-spend balance survive. Then clear local storage and confirm cloud/platform save restores. See the [save QA skill](../game-save-qa/SKILL.md) for merge rules.
6. **Verify ad break timing.** Interstitials only at natural breaks (level end, game over, menu return), never during active play or in the first seconds after load. Confirm a cooldown exists and its initial value does not block the first legitimate break. Rewarded ads must be opt-in, clearly labelled, and grant the reward only after completion. Test with an ad blocker and with ads failing to load — the game must continue either way.
7. **Check lifecycle behaviour.** Pause on tab hide, mute on focus loss if the portal requires it, resume cleanly, handle resize/orientation, and make sure keyboard input does not scroll the host page.
8. **Prepare listing media per portal.** Cover art at each required aspect ratio (commonly landscape, square, and portrait), preview video length/format per spec, icon, and description text. Media must show real gameplay, not a concept render.
9. **Fill the submission form from evidence.** Answer QA questions (save system, ad placements, controls, age rating inputs) from what you actually tested in steps 5–7, not from intention. Declare AI-generated content where the portal asks.
10. **After a rejection, write a post-mortem.** Copy the exact rejection reason, map it to the step above that should have caught it, fix, and add the check to your list before resubmitting. Use the [rejection log template](references/rejection-log.md).

## Criteria and thresholds

- Initial download and total size: within the strictest target portal's published limit, with headroom for the portal's own SDK injection.
- Zero unexplained external requests; every remaining one is named, required, and failure-tolerant.
- Save test passes in both directions: local reload after spending, and fresh-profile cloud restore.
- First interstitial cannot fire before the player has completed at least one meaningful gameplay loop; cooldown between interstitials is explicit and tested, not assumed.
- All listing media match required dimensions exactly; no stretched or letterboxed covers.

## Common pitfalls

- **Wrapper folder in the zip** — the portal cannot find `index.html` and rejects or serves a blank page.
- **Cooldown initialised to "now"** — the first ad break is silently blocked for the whole cooldown window; QA sees zero impressions and the game looks non-monetising.
- **Save merge scored by balance** — spending currency lowers a "total score" used to pick the newer save, so an old save overwrites progress. Merge per field; see game-save-qa.
- **Testing only on a fast desktop** — portals review on modest hardware and mobile viewports; test throttled CPU/network and a small portrait screen.
- **Copying another portal's answers** — SDK, ad, and media rules differ per portal; a correct answer in one form is a wrong answer in another.
- **Submitting the dev build** — debug overlays, console spam, cheat keys, or `localhost` URLs left in the package.

## Acceptance criteria

- [ ] Frozen build identified by version/hash; checks ran on that artifact.
- [ ] Package structure, size, and file count within every target portal's current published limits.
- [ ] External request list reviewed; each item justified and failure-tolerant.
- [ ] Save reload and cloud restore tested after earning *and* spending.
- [ ] Ad timing, cooldown, rewarded flow, and ad-failure path tested.
- [ ] Listing media at exact specs, showing real gameplay.
- [ ] Form answers match tested behaviour; AI-content declaration answered honestly.
- [ ] Rejection post-mortem template ready if the review fails.
