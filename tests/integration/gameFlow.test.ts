import { describe, expect, it } from 'vitest';

import { GameEngine } from '../../src/engine/GameEngine';
import { createCardInstance } from '../../src/cards';
import { CardType, GameState, Player } from '../../src/types';
import { recalculateDerivedState, updatePlayer } from '../../src/utils/state';

type EngineWithInternals = GameEngine & {
  gameStateManager: {
    update: (updater: (state: GameState) => GameState) => GameState;
  };
  playerManager: {
    syncPlayers: (players: Player[]) => void;
  };
  deckManager: {
    setState: (deck: any, discard: any) => void;
  };
};

describe('Integration: full game flow', () => {
  const players = [
    { id: 'A', name: 'Alice' },
    { id: 'B', name: 'Bob' },
    { id: 'C', name: 'Chloe' },
  ];

  const prepareEngineWithState = (state: GameState) => {
    const engine = new GameEngine() as EngineWithInternals;
    engine.startGame({ players, shuffle: false, random: () => 0, startingHandSize: 0 });
    engine.gameStateManager.update(() => state);
    engine.playerManager.syncPlayers(state.players);
    engine.deckManager.setState(state.deck, state.discardPile);
    return engine;
  };

  it('handles blame shift, forced draws, and bomb defuse across players', () => {
    const blameShift = createCardInstance(CardType.BlameShift, 'blame-1');
    const defuse = createCardInstance(CardType.Defuse, 'defuse-1');
    const bomb = createCardInstance(CardType.Bomb, 'bomb-1');
    const skip = createCardInstance(CardType.Skip, 'skip-1');

    const initialState = recalculateDerivedState({
      players: [
        { id: 'A', name: 'Alice', hand: [blameShift], eliminated: false, currentAction: null },
        { id: 'B', name: 'Bob', hand: [defuse], eliminated: false, currentAction: null },
        { id: 'C', name: 'Chloe', hand: [skip], eliminated: false, currentAction: null },
      ],
      currentPlayerIndex: 0,
      deck: [bomb],
      discardPile: [],
      turnOrder: 'clockwise',
      bombProbability: 100,
      deckSize: 1,
      gamePhase: 'playing',
      winner: null,
      log: [],
      pendingDraw: null,
      pendingBomb: null,
      skipNextDraw: false,
      drawFromBottom: false,
    });

    const engine = prepareEngineWithState(initialState);

    // Player A shifts blame to B.
    engine.playCard('A', 'blame-1', { payload: { targetPlayerId: 'B' } });
    let state = engine.getState();
    expect(state.pendingDraw).toEqual({ playerId: 'B', count: 1 });
    expect(state.skipNextDraw).toBe(true);

    // Player B resolves the forced draw and hits a bomb, which should set pending bomb state.
    engine.draw('B');
    state = engine.getState();
    expect(state.pendingBomb?.playerId).toBe('B');

    // Player B uses defuse to place bomb back on top.
    engine.playCard('B', 'defuse-1', { phase: 'reaction', payload: { position: 0 } });
    state = engine.getState();
    expect(state.pendingBomb).toBeNull();
    expect(state.deck.length).toBe(1);

    // End B's turn moves to C.
    engine.endTurn();
    state = engine.getState();
    expect(state.currentPlayerIndex).toBe(1);
    expect(engine.getCurrentPlayerId()).toBe('B');

    engine.endTurn();
    state = engine.getState();
    expect(state.currentPlayerIndex).toBe(2);
    expect(engine.getCurrentPlayerId()).toBe('C');
  });

  it('throws on invalid actions during integration flow', () => {
    const demand = createCardInstance(CardType.Demand, 'demand-1');
    const initialState = recalculateDerivedState({
      players: [
        { id: 'A', name: 'Alice', hand: [demand], eliminated: false, currentAction: null },
        { id: 'B', name: 'Bob', hand: [], eliminated: false, currentAction: null },
      ],
      currentPlayerIndex: 0,
      deck: [],
      discardPile: [],
      turnOrder: 'clockwise',
      bombProbability: 0,
      deckSize: 0,
      gamePhase: 'playing',
      winner: null,
      log: [],
      pendingDraw: null,
      pendingBomb: null,
      skipNextDraw: false,
      drawFromBottom: false,
    });

    const engine = prepareEngineWithState(initialState);

    // Missing payload should trigger validation error.
    expect(() => engine.playCard('A', 'demand-1')).toThrow();
  });
});
