import { Card, CardType } from '../types';

export const countBombs = (cards: Card[]): number =>
  cards.reduce((acc, card) => (card.type === CardType.Bomb ? acc + 1 : acc), 0);

export const calculateBombProbability = (deck: Card[]): number => {
  const total = deck.length;
  if (!total) return 0;
  const bombs = countBombs(deck);
  if (bombs === 0) return 0;
  return (bombs / total) * 100;
};
