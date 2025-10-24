import { Card, CardType, GamePhase, GameState, Player } from '../types';
import { countBombs } from '../utils/probability';

export type PlayTiming = 'before_draw' | 'after_draw';

export interface CardPlayContext {
  playerId: string;
  card: Card;
  timing: PlayTiming;
  payload?: Record<string, unknown>;
}

export interface DrawContext {
  playerId: string;
  forced?: boolean;
}

const CARDS_REQUIRING_TARGET: CardType[] = [
  CardType.Demand,
  CardType.Swap,
  CardType.BlameShift,
  CardType.DoubleBlameShift,
];

const CARDS_FORBIDDEN_TO_PLAY: CardType[] = [CardType.Bomb];

const PHASE_TRANSITIONS: Record<GamePhase, GamePhase[]> = {
  setup: ['playing', 'ended'],
  playing: ['ended'],
  ended: [],
};

const ensurePlayerExists = (state: GameState, playerId: string): Player => {
  const player = state.players.find((item) => item.id === playerId);
  if (!player) {
    throw new Error(`Player ${playerId} does not exist in current game state.`);
  }
  return player;
};

const ensureActivePlayer = (state: GameState, playerId: string): Player => {
  const player = ensurePlayerExists(state, playerId);
  if (player.eliminated) {
    throw new Error(`Player ${playerId} is eliminated and cannot act.`);
  }
  return player;
};

const ensureTargetPlayer = (state: GameState, playerId: string, requesterId: string): Player => {
  const player = ensurePlayerExists(state, playerId);
  if (player.eliminated) {
    throw new Error(`Target player ${playerId} is eliminated.`);
  }
  if (playerId === requesterId) {
    throw new Error('Player cannot target themselves for this action.');
  }
  return player;
};

export class RuleValidator {
  static validatePhaseTransition(current: GamePhase, next: GamePhase) {
    if (current === next) return;
    const allowed = PHASE_TRANSITIONS[current];
    if (!allowed.includes(next)) {
      throw new Error(`Invalid phase transition from ${current} to ${next}.`);
    }
  }

  static validateCardTiming(card: Card, timing: PlayTiming) {
    if (CARDS_FORBIDDEN_TO_PLAY.includes(card.type)) {
      throw new Error(`${card.name} cannot be played manually.`);
    }
    if (timing === 'before_draw' && !card.usableBeforeDraw) {
      throw new Error(`${card.name} cannot be played before drawing.`);
    }
  }

  static validateCardPlay(state: GameState, context: CardPlayContext) {
    if (state.gamePhase !== 'playing') {
      throw new Error('Cards can only be played while the game is in progress.');
    }

    const player = ensureActivePlayer(state, context.playerId);
    RuleValidator.validateCardTiming(context.card, context.timing);

    const pendingBomb = state.pendingBomb;
    if (pendingBomb && pendingBomb.playerId === player.id && context.card.type !== CardType.Defuse) {
      throw new Error('The player must defuse the bomb before taking other actions.');
    }

    if (context.card.type === CardType.Defuse) {
      if (!pendingBomb || pendingBomb.playerId !== player.id) {
        throw new Error('Defuse can only be played in response to a drawn bomb.');
      }
    }

    if (CARDS_REQUIRING_TARGET.includes(context.card.type)) {
      const targetId = (context.payload as { targetPlayerId?: string } | undefined)?.targetPlayerId;
      if (!targetId) {
        throw new Error(`${context.card.name} requires a target player.`);
      }
      const target = ensureTargetPlayer(state, targetId, player.id);

      if (context.card.type === CardType.Demand && target.hand.length === 0) {
        throw new Error('Demand target has no cards to give.');
      }
    }

    if (context.card.type === CardType.Demand) {
      const targetCardId = (context.payload as { cardId?: string } | undefined)?.cardId;
      if (!targetCardId) {
        throw new Error('Demand requires specifying a card identifier.');
      }
    }

    if (context.card.type === CardType.BlameShift || context.card.type === CardType.DoubleBlameShift) {
      const targetId = (context.payload as { targetPlayerId?: string } | undefined)?.targetPlayerId;
      if (targetId) {
        ensureTargetPlayer(state, targetId, player.id);
      }
    }
  }

  static validateDraw(state: GameState, context: DrawContext) {
    if (state.gamePhase !== 'playing') {
      throw new Error('Cards can only be drawn during active play.');
    }

    const player = ensureActivePlayer(state, context.playerId);

    if (!state.deck.length) {
      throw new Error('Cannot draw from an empty deck.');
    }

    const pendingDraw = state.pendingDraw;
    if (pendingDraw) {
      if (pendingDraw.playerId !== player.id) {
        throw new Error(`Player ${player.id} is not designated to draw.`);
      }
      if (pendingDraw.count <= 0) {
        throw new Error('No pending draws remaining for this player.');
      }
    }

    if (state.pendingBomb && state.pendingBomb.playerId === player.id && !context.forced) {
      throw new Error('Player must resolve the pending bomb before drawing again.');
    }
  }

  static ensureValidState(state: GameState) {
    if (state.deckSize !== state.deck.length) {
      throw new Error('Deck size metadata mismatch.');
    }

    const bombCount = countBombs(state.deck);
    const expectedProbability = state.deck.length ? (bombCount / state.deck.length) * 100 : 0;
    if (Math.abs(expectedProbability - state.bombProbability) > 0.0001) {
      throw new Error('Bomb probability metadata mismatch.');
    }
  }
}
