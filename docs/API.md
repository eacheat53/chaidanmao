# Engine API Reference

## GameEngine
```ts
const engine = new GameEngine();
engine.startGame({ players, shuffle?: boolean, random?: () => number, startingHandSize?: number });
engine.playCard(playerId, cardId, options?);
engine.draw(playerId, options?);
engine.endTurn();
engine.restartGame();
engine.getState();
engine.getCurrentPlayerId();
```

- `playCard` automatically validates timing/targets and will throw if the action is illegal.
- `draw` respects blame shift stacks, bottom-draw toggles, and skip effects.
- `restartGame` reuses the last `startGame` configuration.

## RuleValidator
Used internally but available for UI helpers:
```ts
const validator = new RuleValidator();
validator.validatePlayCard(context);
validator.validateDraw(context);
```

## useGameEngine Hook
```ts
const { state, startGame, playCard, drawCard, endTurn, restart } = useGameEngine();
```

Wraps the runtime engine for React components and provides live state snapshots.
