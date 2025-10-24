import { describe, expect, it } from 'vitest';

import { TurnManager } from '../src/managers/TurnManager';

describe('TurnManager', () => {
  const setup = (order = ['A', 'B', 'C'], start?: string) => {
    const manager = new TurnManager();
    manager.initialize(order, start);
    return manager;
  };

  it('initializes with player order and current player', () => {
    const manager = setup(['A', 'B']);
    expect(manager.getCurrentPlayerId()).toBe('A');
    manager.initialize(['X', 'Y', 'Z'], 'Y');
    expect(manager.getCurrentPlayerId()).toBe('Y');
  });

  it('advances respecting direction', () => {
    const manager = setup();
    manager.advance();
    expect(manager.getCurrentPlayerId()).toBe('B');
    manager.advance();
    expect(manager.getCurrentPlayerId()).toBe('C');
    manager.reverseDirection();
    manager.advance();
    expect(manager.getCurrentPlayerId()).toBe('B');
  });

  it('handles skip by advancing once', () => {
    const manager = setup();
    manager.skipCurrentTurn();
    expect(manager.getCurrentPlayerId()).toBe('B');
  });

  it('tracks blame assignments and stacking', () => {
    const manager = setup();
    manager.delegateDrawTo('C', 1);
    manager.delegateDrawTo('C', 2);
    expect(manager.getBlameTarget()).toEqual({ playerId: 'C', drawCount: 3 });
    manager.consumeBlameDraws(2);
    expect(manager.getBlameTarget()).toEqual({ playerId: 'C', drawCount: 1 });
    manager.consumeBlameDraws();
    expect(manager.getBlameTarget()).toBeNull();
  });

  it('removes players and maintains current index', () => {
    const manager = setup(['A', 'B', 'C', 'D'], 'B');
    manager.removePlayer('C');
    expect(manager.getPlayerOrder()).toEqual(['A', 'B', 'D']);
    expect(manager.getCurrentPlayerId()).toBe('B');
    manager.removePlayer('B');
    expect(manager.getCurrentPlayerId()).toBe('D');
    manager.reverseDirection();
    manager.removePlayer('D');
    expect(manager.getCurrentPlayerId()).toBe('A');
  });
});
