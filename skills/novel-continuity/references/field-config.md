# Tracked-field config example

Declare every number that must stay consistent. `aliases` are the exact phrases as written in prose.

```json
{
  "fields": [
    { "name": "balance", "aliases": ["余额", "现金", "balance"], "type": "balance", "jumpThreshold": 100000 },
    { "name": "level", "aliases": ["等级", "level"], "type": "monotonic" },
    { "name": "constitution", "aliases": ["体质", "constitution"], "type": "monotonic" },
    { "name": "potions", "aliases": ["药剂", "potions"], "type": "count" }
  ],
  "flashbackMarkers": ["回忆", "梦中", "flashback"],
  "staleAfterChapters": 15
}
```

- `monotonic`: any decrease is a flag.
- `balance`: change beyond `jumpThreshold` needs a recorded in-story cause.
- `count`: changes should match narrated gains/losses.
- Mentions in chapters or passages marked as flashback are excluded from the main timeline.
