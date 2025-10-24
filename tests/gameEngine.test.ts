import { describe, expect, it } from 'vitest';

import { GameEngine } from '../src/engine/GameEngine';
import { createCardInstance } from '../src/cards';
import { CardType } from '../src/types';
import { recalculateDerivedState, updatePlayer } from '../src/utils/state';

type EngineWithInternals = GameEngine & {
  gameStateManager: any;
  playerManager: any;
  deckManager: any;
};

const players = [
  { id: 'A', name: 'Alice' },
  { id: 'B', name: 'Bob' },
];

describe('GameEngine integration', () => {
  it('starts a game with players and hands', () => {
    const engine = new GameEngine();
    const state = engine.startGame({ players, shuffle: false, random: () => 0 });

    expect(state.players).toHaveLength(2);
    expect(state.players[0].hand.length).toBeGreaterThanOrEqual(5);
    expect(state.gamePhase).toBe('playing');
    expect(engine.getCurrentPlayerId()).toBe('A');
  });

  it('allows drawing cards and updates hand size', () => {
    const engine = new GameEngine() as EngineWithInternals;
    engine.startGame({ players, shuffle: false, random: () => 0 });
    const skip = createCardInstance(CardType.Skip, 'skip-test');
    (engine as any).deckManager.addToTop(skip);

    const before = engine.getState();
    const initialHand = before.players[0].hand.length;
    engine.draw('A');
    const after = engine.getState();
    expect(after.players[0].hand.length).toBe(initialHand + 1);
  });

  it('eliminates player without defuse after drawing bomb', () => {
    const engine = new GameEngine() as EngineWithInternals;
    engine.startGame({ players, shuffle: false, random: () => 0 });

    const bomb = createCardInstance(CardType.Bomb, 'bomb-test');
    (engine as any).deckManager.addToTop(bomb);

    let state = engine.getState();
    state = recalculateDerivedState(
      updatePlayer(state, 'A', (player) => ({
        ...player,
        hand: player.hand.filter((card) => card.type !== CardType.Defuse),
      })),
    );
    (engine as any).gameStateManager.update(() => state);
    (engine as any).playerManager.syncPlayers(state.players);

    engine.draw('A');
    const after = engine.getState();
    expect(after.players.find((player) => player.id === 'A')?.eliminated).toBe(true);
  });

  it('sets pending bomb when player holds a defuse card', () => {
    const engine = new GameEngine() as EngineWithInternals;
    engine.startGame({ players, shuffle: false, random: () => 0 });

    const bomb = createCardInstance(CardType.Bomb, 'bomb-pending');
    (engine as any).deckManager.addToTop(bomb);

    let state = engine.getState();
    const defuse = createCardInstance(CardType.Defuse, 'defuse-extra');
    state = recalculateDerivedState(
      updatePlayer(state, 'A', (player) => ({
        ...player,
        hand: [...player.hand, defuse],
      })),
    );
    (engine as any).gameStateManager.update(() => state);
    (engine as any).playerManager.syncPlayers(state.players);

    engine.draw('A');
    const after = engine.getState();
    expect(after.pendingBomb?.playerId).toBe('A');
    expect(after.pendingBomb?.bombCard.id).toBe('bomb-pending');
    const hand = after.players.find((player) => player.id === 'A')?.hand ?? [];
    expect(hand.some((card) => card.type === CardType.Defuse)).toBe(true);
  });

  it('plays a skip card and keeps turn state consistent', () => {
    const engine = new GameEngine() as EngineWithInternals;
    engine.startGame({ players, shuffle: false, random: () => 0 });
    const skip = createCardInstance(CardType.Skip, 'skip-play');

    let state = engine.getState();
    state = recalculateDerivedState(
      updatePlayer(state, 'A', (player) => ({
        ...player,
        hand: [...player.hand, skip],
      })),
    );
    (engine as any).gameStateManager.update(() => state);
    (engine as any).playerManager.syncPlayers(state.players);

    engine.playCard('A', 'skip-play');
    const after = engine.getState();
    expect(after.log[after.log.length - 1].message).toContain('played');
  });

  it('uses balanced starting hand sizes per player count', () => {
    const engineSmall = new GameEngine() as EngineWithInternals;
    const stateSmall = engineSmall.startGame({ players: players.slice(0, 3), shuffle: false, random: () => 0 });
    expect(stateSmall.players[0].hand.length).toBe(5);

    const engineLarge = new GameEngine() as EngineWithInternals;
    const sixPlayers = [
      { id: 'A', name: 'Alice' },
      { id: 'B', name: 'Bob' },
      { id: 'C', name: 'Chloe' },
      { id: 'D', name: 'Drew' },
      { id: 'E', name: 'Eli' },
      { id: 'F', name: 'Fran' },
    ];
    const stateLarge = engineLarge.startGame({ players: sixPlayers, shuffle: false, random: () => 0 });
    expect(stateLarge.players[0].hand.length).toBe(4);
  });

  it('restarts game using cached configuration', () => {
    const engine = new GameEngine() as EngineWithInternals;
    engine.startGame({ players, shuffle: false, random: () => 0, startingHandSize: 1 });
    const initialState = engine.getState();
    expect(initialState.players[0].hand.length).toBeGreaterThan(0);

    engine.draw('A');
    const changedState = engine.getState();
    expect(changedState.log.length).toBeGreaterThan(0);

    const restarted = engine.restartGame();
    expect(restarted.players[0].hand.length).toBeGreaterThan(0);
    expect(restarted.log.length).toBe(1);
    expect(engine.getCurrentPlayerId()).toBe('A');
  });

});
