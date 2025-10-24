import { Card, CardType } from '../types';
import { createCardInstance } from '../cards';
import { cloneCards, cloneCard } from '../utils/state';
import { drawFromDeck, insertCardAtPosition, shuffleDeck } from '../utils/deck';

type RandomFn = () => number;

type IdGenerator = (type: CardType, sequence: number) => string;

type InitializeOptions = {
  shuffle?: boolean;
  random?: RandomFn;
  idGenerator?: IdGenerator;
};

type DrawOptions = {
  count?: number;
  fromBottom?: boolean;
  addToDiscard?: boolean;
};

type CardDistribution = Record<CardType, number>;

const BASE_DISTRIBUTION_FOR_SIX_PLAYERS: Record<CardType, number> = {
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
};

const DEFAULT_ID_GENERATOR: IdGenerator = (type, sequence) => `${type.toLowerCase()}-${sequence}`;

export class DeckManager {
  private cards: Card[] = [];
  private discardPile: Card[] = [];
  private sequence = 0;
  private currentDistribution: CardDistribution | null = null;

  /**
   * Builds a deck tuned for the supplied player count. Passing a random
   * function allows deterministic tests.
   */
  initialize(playerCount: number, options: InitializeOptions = {}) {
    if (playerCount < 2 || playerCount > 6) {
      throw new Error('DeckManager supports between 2 and 6 players.');
    }
    this.reset();
    const distribution = this.calculateDistribution(playerCount);
    const idGenerator = options.idGenerator ?? DEFAULT_ID_GENERATOR;
    const cards: Card[] = [];

    (Object.keys(distribution) as CardType[]).forEach((type) => {
      const count = distribution[type];
      for (let i = 0; i < count; i += 1) {
        const card = createCardInstance(type, idGenerator(type, this.sequence));
        this.sequence += 1;
        cards.push(card);
      }
    });

    const shouldShuffle = options.shuffle !== false;
    const random = options.random ?? Math.random;
    this.cards = shouldShuffle ? shuffleDeck(cards, random) : cloneCards(cards);
    this.currentDistribution = { ...distribution };
  }

  reset() {
    this.cards = [];
    this.discardPile = [];
    this.sequence = 0;
    this.currentDistribution = null;
  }

  getDeck(): Card[] {
    return cloneCards(this.cards);
  }

  getDiscardPile(): Card[] {
    return cloneCards(this.discardPile);
  }

  getDeckSize(): number {
    return this.cards.length;
  }

  getDistribution(): CardDistribution | null {
    return this.currentDistribution ? { ...this.currentDistribution } : null;
  }

  shuffle(random: RandomFn = Math.random) {
    this.cards = shuffleDeck(this.cards, random);
  }

  draw(options: DrawOptions = {}): Card[] {
    const { count = 1, fromBottom = false, addToDiscard = false } = options;
    const { remaining, drawn } = drawFromDeck(this.cards, count, { fromBottom });
    this.cards = remaining;
    if (addToDiscard) {
      this.discardPile.push(...drawn.map(cloneCard));
    }
    return drawn;
  }

  insert(card: Card, position: number) {
    this.cards = insertCardAtPosition(this.cards, card, position);
  }

  addToTop(card: Card) {
    this.insert(card, 0);
  }

  addToBottom(card: Card) {
    this.insert(card, this.cards.length);
  }

  discard(cards: Card | Card[]) {
    const toDiscard = Array.isArray(cards) ? cards : [cards];
    this.discardPile.push(...toDiscard.map(cloneCard));
  }

  peek(count: number): Card[] {
    if (count < 0) throw new Error('Cannot peek a negative number of cards');
    return this.cards.slice(0, count).map(cloneCard);
  }

  setState(deck: Card[], discardPile: Card[] = []) {
    this.cards = cloneCards(deck);
    this.discardPile = cloneCards(discardPile);
  }

  countByType(type: CardType): number {
    return this.cards.reduce((acc, card) => (card.type === type ? acc + 1 : acc), 0);
  }

  getBombCount(): number {
    return this.countByType(CardType.Bomb);
  }

  load(deck: Card[], discardPile: Card[] = []) {
    this.cards = cloneCards(deck);
    this.discardPile = cloneCards(discardPile);
  }

  private calculateDistribution(playerCount: number): CardDistribution {
    const ratio = playerCount / 6;
    const distribution: Partial<CardDistribution> = {};

    const scale = (type: CardType, options: { min?: number; max?: number } = {}) => {
      const baseCount = BASE_DISTRIBUTION_FOR_SIX_PLAYERS[type];
      const scaled = Math.round(baseCount * ratio);
      const min = options.min ?? 1;
      const max = options.max ?? Number.POSITIVE_INFINITY;
      return Math.min(max, Math.max(min, scaled));
    };

    (Object.keys(BASE_DISTRIBUTION_FOR_SIX_PLAYERS) as CardType[]).forEach((type) => {
      switch (type) {
        case CardType.Bomb:
          distribution[type] = Math.max(1, playerCount - 1);
          break;
        case CardType.Defuse:
          distribution[type] = Math.max(playerCount + 2, scale(type, { min: playerCount }));
          break;
        case CardType.Skip:
          distribution[type] = scale(type, { min: playerCount <= 3 ? 4 : 5 });
          break;
        case CardType.BlameShift:
          distribution[type] = scale(type, { min: playerCount <= 3 ? 2 : 3 });
          break;
        case CardType.DoubleBlameShift:
          distribution[type] = scale(type, { min: 1, max: playerCount <= 3 ? 2 : 4 });
          break;
        case CardType.DrawBottom:
          distribution[type] = scale(type, { min: playerCount >= 5 ? 3 : 2 });
          break;
        default:
          distribution[type] = scale(type);
      }
    });

    return distribution as CardDistribution;
  }
}
