import type { Card } from './Card';
import type { GameState } from './GameState';
import type { Player } from './Player';

export interface CardEffectParams {
  gameState: GameState;
  player: Player;
  payload?: Record<string, unknown>;
}

export type CardEffect = (params: CardEffectParams) => GameState;

export type CardEffectFactory = (card: Card) => CardEffect;
