import { describe, expect, it } from 'vitest';

import { GameStateManager } from '../src/engine/GameStateManager';
import { createCardInstance } from '../src/cards';
import { CardType, GamePhase } from '../src/types';

const createPlayers = () => [
  { id: 'A', name: 'Alice', hand: [], eliminated: false, currentAction: null },
  { id: 'B', name: 'Bob', hand: [], eliminated: false, currentAction: null },
];

describe('GameStateManager', () => {
  it('initializes state with provided configuration', () => {
    const manager = new GameStateManager();
    const deck = [createCardInstance(CardType.Skip, 'skip-1')];

    manager.initialize({ players: createPlayers(), deck, currentPlayerIndex: 1, turnOrder: 'counterclockwise' });
    const state = manager.getState();

    expect(state.players).toHaveLength(2);
    expect(state.deck).toHaveLength(1);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.turnOrder).toBe('counterclockwise');
    expect(state.gamePhase).toBe('setup');
  });

  it('handles phase transitions with validation', () => {
    const manager = new GameStateManager();
    manager.transitionPhase('playing');
    expect(manager.getState().gamePhase).toBe('playing');
    manager.endGame(null);
    expect(manager.getState().gamePhase).toBe('ended');
    expect(() => manager.transitionPhase('playing')).toThrowError();
  });

  it('updates deck and recalculates derived fields', () => {
    const manager = new GameStateManager();
    const deck = [
      createCardInstance(CardType.Bomb, 'bomb-1'),
      createCardInstance(CardType.Skip, 'skip-1'),
    ];
    manager.setDeck(deck);
    const state = manager.getState();

    expect(state.deckSize).toBe(2);
    expect(state.bombProbability).toBeCloseTo(50);
  });

  it('logs messages with timestamp', () => {
    const manager = new GameStateManager();
    manager.log('Test message', 'A');
    const state = manager.getState();
    expect(state.log).toHaveLength(1);
    expect(state.log[0].message).toBe('Test message');
    expect(state.log[0].playerId).toBe('A');
  });

  it('serializes and hydrates state', () => {
    const manager = new GameStateManager();
    manager.initialize({ players: createPlayers(), deck: [] });
    manager.log('Serialized message');
    manager.setPendingDraw({ playerId: 'A', count: 2 });

    const serialized = manager.serialize();
    const newManager = new GameStateManager();
    newManager.hydrate(serialized);

    const state = newManager.getState();
    expect(state.pendingDraw?.count).toBe(2);
    expect(state.log[0].message).toBe('Serialized message');
  });

  it('tracks pending bomb and skip toggles', () => {
    const manager = new GameStateManager();
    const bomb = createCardInstance(CardType.Bomb, 'bomb-1');
    manager.setPendingBomb({ playerId: 'A', bombCard: bomb });
    manager.setSkipNextDraw(true);
    manager.setDrawFromBottom(true);
    const state = manager.getState();

    expect(state.pendingBomb?.playerId).toBe('A');
    expect(state.skipNextDraw).toBe(true);
    expect(state.drawFromBottom).toBe(true);
  });
});
