# Caption thresholds (starting points)

Tune per audience and platform; keep the tuned values in one config file.

| Check | Alphabetic text | CJK text | Notes |
|---|---|---|---|
| Reading speed warn | > 20 CPS | > 12 chars/sec | CPS = characters ÷ cue duration |
| Reading speed fail | > 25 CPS | > 15 chars/sec | Split, extend, or trim the cue |
| Min cue duration | 0.8 s | 0.8 s | Shorter = flash caption |
| Max lines per cue | 2 | 2 | Vertical video especially |
| Min gap between cues | 80 ms | 80 ms | Below this, merge instead |
| Line width | fit safe area | count CJK glyph as width 2 | Check on phone-size preview |

Fix order for fast cues: split at a phrase boundary → extend into the following gap → trim words. Never fix by shrinking the font.
