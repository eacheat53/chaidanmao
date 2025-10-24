import { describe, expect, it } from 'vitest';

import { DeckManager } from '../src/managers/DeckManager';
import { CardType } from '../src/types';
import { createCardInstance } from '../src/cards';

const collectCounts = (cards: ReturnType<DeckManager['getDeck']>) => {
  const counts: Partial<Record<CardType, number>> = {};
  cards.forEach((card) => {
    counts[card.type] = (counts[card.type] ?? 0) + 1;
  });
  return counts as Record<CardType, number>;
};

describe('DeckManager', () => {
  const idGen = (type: CardType, seq: number) => `${type}-${seq}`;

  it('initializes deck for six players with expected counts', () => {
    const manager = new DeckManager();
    manager.initialize(6, { shuffle: false, idGenerator: idGen });

    const deck = manager.getDeck();
    const counts = collectCounts(deck);

    expect(manager.getDeckSize()).toBe(deck.length);
    expect(counts[CardType.Bomb]).toBe(5);
    expect(counts[CardType.Defuse]).toBe(8);
    expect(counts[CardType.Skip]).toBe(8);
    expect(counts[CardType.DoubleBlameShift]).toBe(4);
    expect(manager.getDistribution()).toStrictEqual({
      [CardType.Bomb]: 5,
      [CardType.Defuse]: 8,
      [CardType.Predict]: 5,
      [CardType.Peek]: 5,
      [CardType.Demand]: 5,
      [CardType.Swap]: 3,
      [CardType.Shuffle]: 5,
      [CardType.Skip]: 8,
      [CardType.Reverse]: 7,
      [CardType.BlameShift]: 6,
      [CardType.DoubleBlameShift]: 4,
      [CardType.DrawBottom]: 4,
    });
  });

  it('scales deck for three players', () => {
    const manager = new DeckManager();
    manager.initialize(3, { shuffle: false, idGenerator: idGen });
    const counts = collectCounts(manager.getDeck());

    expect(counts[CardType.Bomb]).toBe(2);
    expect(counts[CardType.Defuse]).toBe(5);
    expect(counts[CardType.Skip]).toBe(4);
    expect(counts[CardType.Swap]).toBe(2);
  });

  it('draw removes cards from the top by default', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const [first, second] = manager.getDeck();

    const drawn = manager.draw({ count: 2 });

    expect(drawn[0].id).toBe(first.id);
    expect(drawn[1].id).toBe(second.id);
    expect(manager.getDeckSize()).toBe(manager.getDeck().length);
  });

  it('draw from bottom retrieves last card', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const deck = manager.getDeck();
    const lastCard = deck[deck.length - 1];

    const drawn = manager.draw({ fromBottom: true });
    expect(drawn).toHaveLength(1);
    expect(drawn[0].id).toBe(lastCard.id);
  });

  it('insert positions card correctly', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const customCard = createCardInstance(CardType.Skip, 'custom-card');

    manager.insert(customCard, 1);
    const deck = manager.getDeck();
    expect(deck[1].id).toBe('custom-card');
  });

  it('peek returns top cards without mutating deck', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const originalTop = manager.getDeck().slice(0, 3).map((card) => card.id);

    const peeked = manager.peek(3).map((card) => card.id);
    expect(peeked).toEqual(originalTop);
    expect(manager.getDeck()[0].id).toEqual(originalTop[0]);
  });

  it('shuffle uses provided random function', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const originalIds = manager.getDeck().map((card) => card.id);

    let calls = 0;
    manager.shuffle(() => {
      calls += 1;
      return 0.1 * calls;
    });

    const shuffledIds = manager.getDeck().map((card) => card.id);
    expect(shuffledIds).not.toEqual(originalIds);
  });

  it('discard stores cards separately', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const [first] = manager.draw();
    manager.discard(first);

    const discardPile = manager.getDiscardPile();
    expect(discardPile).toHaveLength(1);
    expect(discardPile[0].id).toBe(first.id);
  });

  it('throws when attempting to draw more cards than available', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    const total = manager.getDeckSize();
    expect(() => manager.draw({ count: total + 1 })).toThrow();
  });

  it('counts bombs in deck', () => {
    const manager = new DeckManager();
    manager.initialize(2, { shuffle: false, idGenerator: idGen });
    expect(manager.getBombCount()).toBeGreaterThanOrEqual(1);
  });

  it('balances distribution across player counts', () => {
    const managerTwo = new DeckManager();
    managerTwo.initialize(2, { shuffle: false, idGenerator: idGen });
    const distributionTwo = managerTwo.getDistribution();
    expect(distributionTwo[CardType.Bomb]).toBe(1);
    expect(distributionTwo[CardType.Defuse]).toBeGreaterThanOrEqual(4);
    expect(distributionTwo[CardType.DoubleBlameShift]).toBeLessThanOrEqual(2);

    const managerFive = new DeckManager();
    managerFive.initialize(5, { shuffle: false, idGenerator: idGen });
    const distributionFive = managerFive.getDistribution();
    expect(distributionFive[CardType.Bomb]).toBe(4);
    expect(distributionFive[CardType.Defuse]).toBeGreaterThanOrEqual(7);
    expect(distributionFive[CardType.Skip]).toBeGreaterThanOrEqual(5);
  });

});
