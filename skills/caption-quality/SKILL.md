---
name: caption-quality
description: "Use when checking subtitle or caption quality for short video, SRT or VTT files, reading speed in characters per second, line length and width, flash captions, overlaps and gaps, or pre-publish caption QA for vertical video. 触发：字幕体检、字幕阅读速度、闪现字幕、短视频字幕。"
---

# Caption Quality（字幕体检）

## When to use

- A short video, explainer, or AI-generated clip is about to be published with burned-in or sidecar captions.
- Viewers complain captions are too fast, too small, or flash by unreadably.
- You generate captions automatically (ASR or TTS alignment) and need a repeatable pre-publish check.

## Steps

1. **Check reading speed (CPS)** — characters per second per cue. Use the right yardstick per language:
   - Alphabetic text: warn above ~20 CPS, fail above ~25 CPS for general audiences.
   - CJK text: count characters, warn above ~12 chars/sec; CJK characters carry more information each, so the alphabetic limit is far too lax.
   Fix by splitting the cue, extending its duration into the following gap, or trimming words — in that order.
2. **Check line length by display width**, not character count. A CJK glyph is roughly twice the width of a Latin glyph. For vertical (9:16) video, keep lines short enough to sit inside the safe area above platform UI overlays (title, buttons, progress bar).
3. **Limit lines per cue** to two. Three-line cues on vertical video cover the subject and collide with platform chrome.
4. **Hunt flash captions**: cues shorter than ~0.8s are unreadable even if short. Merge with a neighbour or extend.
5. **Check overlaps and gaps.** Overlapping cues render unpredictably across players. Gaps under ~80ms between cues cause flicker; either merge or enforce a minimum gap.
6. **Check timing sanity**: cues in monotonic order, no zero/negative durations, first cue not starting before speech, last cue ending before the video ends.
7. **Read the captions muted, at full speed, on a phone-sized preview.** Automated checks catch arithmetic; only a muted watch catches captions that are technically legal but exhausting.
8. **Automate the arithmetic** in your pipeline (a caption linter in CI or a pre-publish script) so every video gets the same check, and keep the thresholds in one config. See [references/thresholds.md](references/thresholds.md).

## Criteria and thresholds

- CPS within the language-appropriate limit for every cue, not just on average.
- Display width per line fits the target aspect ratio's safe area; max two lines per cue.
- No cue shorter than ~0.8s; no overlaps; gaps either zero-merged or ≥ ~80ms.
- Muted phone-size watch-through completed without pausing or rewinding.

## Common pitfalls

- **Applying English CPS limits to CJK captions** — passes the checker, unreadable for viewers.
- **Counting characters instead of display width** — mixed CJK/Latin lines overflow the safe area.
- **ASR segment boundaries trusted blindly** — recognisers emit flash cues and mid-phrase splits; always lint after generation.
- **Captions under platform UI** — bottom-anchored text hidden behind the title/buttons on vertical platforms.
- **Fixing CPS by shrinking font** — smaller text at the same speed is worse, not better.

## Acceptance criteria

- [ ] Every cue passes CPS for its language.
- [ ] Line width and line count fit the target format's safe area.
- [ ] No flash cues, overlaps, or flicker gaps.
- [ ] Muted watch-through on a phone-sized preview passed.
- [ ] Thresholds recorded in config so the next video is checked identically.
