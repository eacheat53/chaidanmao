import { describe, expect, it } from 'vitest';

import { PlayerManager } from '../src/managers/PlayerManager';
import { createCardInstance } from '../src/cards';
import { CardType } from '../src/types';

const createManager = () => {
  const manager = new PlayerManager();
  manager.initialize([
    { id: 'A', name: 'Alice' },
    { id: 'B', name: 'Bob' },
  ]);
  return manager;
};

describe('PlayerManager', () => {
  it('initializes players with default fields', () => {
    const manager = createManager();
    const players = manager.getPlayers();

    expect(players).toHaveLength(2);
    expect(players[0].hand).toEqual([]);
    expect(players[0].eliminated).toBe(false);
  });

  it('allows drawing cards into hand', () => {
    const manager = createManager();
    const card = createCardInstance(CardType.Skip, 'skip-1');
    manager.drawCard('A', card);

    const hand = manager.getHand('A');
    expect(hand).toHaveLength(1);
    expect(hand[0].id).toBe('skip-1');
  });

  it('plays cards from hand', () => {
    const manager = createManager();
    const card = createCardInstance(CardType.Skip, 'skip-1');
    manager.drawCard('A', card);

    const played = manager.playCard('A', 'skip-1');
    expect(played.id).toBe('skip-1');
    expect(manager.getHand('A')).toHaveLength(0);
  });

  it('marks players as eliminated', () => {
    const manager = createManager();
    manager.eliminatePlayer('B');

    expect(manager.isEliminated('B')).toBe(true);
    expect(manager.getActivePlayers()).toHaveLength(1);
  });

  it('updates current action state', () => {
    const manager = createManager();
    manager.setCurrentAction('A', { type: 'TEST', payload: { foo: 'bar' } });

    const player = manager.getPlayer('A');
    expect(player?.currentAction?.type).toBe('TEST');
    manager.clearCurrentAction('A');
    expect(manager.getPlayer('A')?.currentAction).toBeNull();
  });

  it('removes cards via predicate', () => {
    const manager = createManager();
    const skip = createCardInstance(CardType.Skip, 'skip-1');
    const bomb = createCardInstance(CardType.Bomb, 'bomb-1');
    manager.drawCards('A', [skip, bomb]);

    const removed = manager.removeCard('A', (card) => card.type === CardType.Bomb);
    expect(removed?.id).toBe('bomb-1');
    expect(manager.getHand('A')).toHaveLength(1);
  });

  it('revives eliminated players', () => {
    const manager = createManager();
    manager.eliminatePlayer('A');
    expect(manager.isEliminated('A')).toBe(true);
    manager.revivePlayer('A');
    expect(manager.isEliminated('A')).toBe(false);
  });

});
