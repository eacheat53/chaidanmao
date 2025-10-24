# Bomb Disposal Cat

Early scaffolding for the Bomb Disposal Cat (拆弹猫) game engine. This repository currently provides development tooling and directory structure to support future tasks.

## Getting Started

```bash
npm install
npm run build
npm run dev
```

- `npm run dev` boots a placeholder engine entry point for smoke testing.
- `npm run build` compiles TypeScript sources into the `dist/` folder.

## Project Layout

- `src/engine` – core game engine coordination.
- `src/managers` – deck, player, and turn management scaffolding.
- `src/cards` – card definitions (to be implemented in later tasks).
- `src/types` – shared TypeScript types.
- `src/utils` – shared helper utilities.
- `tests` – reserved for automated tests.

Refer to `.spec-workflow/specs/bomb-disposal-cat` for detailed requirements and task breakdowns.


## Balance & Card Distribution

The deck scales based on player count to keep the experience tense but fair. The default configuration now uses the following distribution (card counts per player count):

| Players | Bomb | Defuse | Predict | Peek | Demand | Swap | Shuffle | Skip | Reverse | Blame Shift | Double Blame Shift | Draw Bottom |
|---------|-----:|-------:|--------:|-----:|-------:|-----:|--------:|-----:|--------:|-------------:|--------------------:|------------:|
| 2       | 1 | 4 | 2 | 2 | 2 | 1 | 2 | 4 | 2 | 2 | 1 | 2 |
| 3       | 2 | 5 | 3 | 3 | 3 | 2 | 3 | 4 | 4 | 3 | 2 | 2 |
| 4       | 3 | 6 | 3 | 3 | 3 | 2 | 3 | 5 | 5 | 4 | 3 | 3 |
| 5       | 4 | 7 | 4 | 4 | 4 | 3 | 4 | 7 | 6 | 5 | 3 | 3 |
| 6       | 5 | 8 | 5 | 5 | 5 | 3 | 5 | 8 | 7 | 6 | 4 | 4 |

Five or more players receive slightly smaller starting hands (four cards) to keep the draw pile healthy, while smaller tables retain five-card openings. Blame-oriented cards are intentionally capped for low player counts to avoid runaway cascades, and skip/draw modifiers stay plentiful so everyone has tactical outs.


## Further Reading
- [Deployment Guide](docs/DEPLOYMENT.md)
- [User Manual](docs/USER_MANUAL.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Developer Guide](docs/DEVELOPER_GUIDE.md)
- [API Reference](docs/API.md)
