# Architecture Overview

```
BombDisposalCat
├── Engine
│   ├── GameEngine       → orchestrates turn flow and exposes public API
│   ├── GameStateManager → immutable state updates, logging, persistence
│   ├── DeckManager      → shuffling, drawing, distribution logic
│   ├── PlayerManager    → player records, hands, elimination
│   └── TurnManager      → direction, current player, blame tracking
├── Cards                → card definitions and effect implementations
├── UI                   → React components, hooks, and prompts
└── Tests                → unit, integration, and UI coverage
```

The engine keeps mutations confined to managers and derives UI-ready state via `GameStateManager`. React components consume the state through `useGameEngine`, which wraps the runtime API with hooks.

## Data Flow
1. **Actions** (UI or tests) call `GameEngine` methods (`playCard`, `draw`, `endTurn`).
2. `RuleValidator` verifies legality before delegation.
3. Managers update internal collections; `GameStateManager` recalculates derived values (deck size, bomb probability, logs).
4. The UI hook re-renders with the latest state snapshot and displays prompts when effects require targets or bomb placement.

This separation allows deterministic tests while keeping UI state synchronized with the core game logic.
