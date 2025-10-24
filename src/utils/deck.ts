import { Card } from '../types';
import { cloneCard } from './state';

type RandomFn = () => number;

export const shuffleDeck = (deck: Card[], random: RandomFn = Math.random): Card[] => {
  const cloned = deck.map(cloneCard);
  for (let i = cloned.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const temp = cloned[i]!;
    cloned[i] = cloned[j]!;
    cloned[j] = temp;
  }
  return cloned;
};

export const drawFromDeck = (
  deck: Card[],
  count: number,
  options: { fromBottom?: boolean } = {},
): { remaining: Card[]; drawn: Card[] } => {
  const { fromBottom = false } = options;
  if (count < 0) throw new Error('Cannot draw a negative number of cards');
  if (count === 0) return { remaining: deck.map(cloneCard), drawn: [] };
  if (count > deck.length) {
    throw new Error('Not enough cards in deck to draw the requested amount');
  }
  const cloned = deck.map(cloneCard);
  const drawn: Card[] = [];
  for (let i = 0; i < count; i += 1) {
    const card = fromBottom ? cloned.pop() : cloned.shift();
    if (!card) {
      throw new Error('Unexpected empty deck during draw');
    }
    drawn.push(card);
  }
  return { remaining: cloned, drawn };
};

export const insertCardAtPosition = (
  deck: Card[],
  card: Card,
  position: number,
): Card[] => {
  if (position < 0 || position > deck.length) {
    throw new Error('Invalid deck position');
  }
  const cloned = deck.map(cloneCard);
  cloned.splice(position, 0, cloneCard(card));
  return cloned;
};

export const removeCardById = (deck: Card[], cardId: string): { remaining: Card[]; removed: Card | null } => {
  const cloned = deck.map(cloneCard);
  const index = cloned.findIndex((card) => card.id === cardId);
  if (index === -1) {
    return { remaining: cloned, removed: null };
  }
  const removed = cloned.splice(index, 1)[0]!;
  return { remaining: cloned, removed };
};
