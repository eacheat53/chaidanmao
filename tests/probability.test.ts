import { describe, expect, it } from 'vitest';

import { countBombs, calculateBombProbability } from '../src/utils/probability';
import { createCardInstance } from '../src/cards';
import { CardType } from '../src/types';

describe('Bomb probability utilities', () => {
  const createDeck = (types: CardType[]) => types.map((type, index) => createCardInstance(type, `${type}-${index}`));

  it('counts bombs in a deck', () => {
    const deck = createDeck([CardType.Bomb, CardType.Skip, CardType.Bomb]);
    expect(countBombs(deck)).toBe(2);
  });

  it('calculates probability correctly', () => {
    const deck = createDeck([CardType.Bomb, CardType.Skip, CardType.Defuse, CardType.Bomb]);
    expect(calculateBombProbability(deck)).toBeCloseTo(50);
  });

  it('returns zero when deck empty or no bombs', () => {
    expect(calculateBombProbability([])).toBe(0);
    const deck = createDeck([CardType.Skip, CardType.Defuse]);
    expect(calculateBombProbability(deck)).toBe(0);
  });
});
