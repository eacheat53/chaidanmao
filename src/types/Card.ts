import { CardType } from './CardType';
import { CardEffect } from './CardEffect';

export interface Card {
  id: string;
  type: CardType;
  name: string;
  description: string;
  usableBeforeDraw: boolean;
  effect: CardEffect;
}
