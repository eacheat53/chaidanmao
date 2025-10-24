import { Player } from './Player';
import { Card } from './Card';
import { GameLogEntry } from './GameLogEntry';

export type TurnOrder = 'clockwise' | 'counterclockwise';
export type GamePhase = 'setup' | 'playing' | 'ended';

export interface PendingDrawState {
  playerId: string;
  count: number;
}

export interface PendingBombState {
  playerId: string;
  bombCard: Card;
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  deck: Card[];
  discardPile: Card[];
  turnOrder: TurnOrder;
  bombProbability: number;
  deckSize: number;
  gamePhase: GamePhase;
  winner: Player | null;
  log: GameLogEntry[];
  pendingDraw: PendingDrawState | null;
  pendingBomb: PendingBombState | null;
  skipNextDraw: boolean;
  drawFromBottom: boolean;
}
