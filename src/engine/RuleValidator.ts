import { Card, CardType, GamePhase, GameState, Player } from '../types';

export type PlayPhase = 'before-draw' | 'after-draw' | 'reaction';

export interface PlayCardContext {
  playerId: string;
  card: Card;
  gameState: GameState;
  phase: PlayPhase;
  currentPlayerId: string | null;
  payload?: Record<string, unknown>;
}

export interface DrawValidationContext {
  playerId: string;
  gameState: GameState;
  drawCount: number;
  currentPlayerId: string | null;
}

export interface ValidationResult {
  valid: boolean;
  reasons: string[];
}

const cardsRequiringTargets = new Set<CardType>([
  CardType.Demand,
  CardType.Swap,
  CardType.BlameShift,
  CardType.DoubleBlameShift,
]);

const reactionOnlyCards = new Set<CardType>([CardType.Defuse]);

const preDrawRestrictedCards = new Set<CardType>([CardType.Bomb]);

export class RuleValidator {
  private static readonly PHASE_TRANSITIONS: Record<GamePhase, GamePhase[]> = {
    setup: ['playing', 'ended'],
    playing: ['ended'],
    ended: [],
  };

  validatePlayCard(context: PlayCardContext): ValidationResult {
    const reasons: string[] = [];
    const { gameState, playerId, card, phase, currentPlayerId } = context;

    if (gameState.gamePhase !== 'playing') {
      reasons.push('Cannot play cards outside of the playing phase.');
    }

    const player = this.findPlayer(gameState, playerId, reasons);

    if (player) {
      if (player.eliminated) {
        reasons.push('Eliminated players cannot perform actions.');
      }

      if (!player.hand.some((handCard) => handCard.id === card.id)) {
        reasons.push('Card must be in player hand to be played.');
      }

      const pendingBomb = gameState.pendingBomb;
      if (pendingBomb && pendingBomb.playerId === playerId && card.type !== CardType.Defuse) {
        reasons.push('Player must resolve the pending bomb before other actions.');
      }
    }

    if (phase !== 'reaction' && currentPlayerId && playerId !== currentPlayerId) {
      reasons.push('Only the active player may act during their turn.');
    }

    if (phase === 'before-draw' && !card.usableBeforeDraw) {
      reasons.push('This card cannot be played before drawing.');
    }

    if (phase === 'reaction' && !reactionOnlyCards.has(card.type)) {
      reasons.push('Only reaction cards may be played during a reaction phase.');
    }

    if (preDrawRestrictedCards.has(card.type)) {
      reasons.push('Bomb cards cannot be played manually.');
    }

    switch (card.type) {
      case CardType.Defuse: {
        const pendingBomb = gameState.pendingBomb;
        if (!pendingBomb || pendingBomb.playerId !== playerId) {
          reasons.push('Defuse can only be used when this player has drawn a bomb.');
        }
        break;
      }
      case CardType.Demand:
      case CardType.Swap:
      case CardType.BlameShift:
      case CardType.DoubleBlameShift: {
        this.validateTargetedAction(context, reasons, { requireTargetHand: card.type === CardType.Demand });
        break;
      }
      default:
        break;
    }

    return { valid: reasons.length === 0, reasons };
  }

  validateDraw(context: DrawValidationContext): ValidationResult {
    const reasons: string[] = [];
    const { gameState, playerId, drawCount, currentPlayerId } = context;

    if (gameState.gamePhase !== 'playing') {
      reasons.push('Cannot draw cards outside of the playing phase.');
    }

    if (drawCount <= 0) {
      reasons.push('Draw count must be a positive number.');
    }

    const player = this.findPlayer(gameState, playerId, reasons);

    if (player && player.eliminated) {
      reasons.push('Eliminated players cannot draw cards.');
    }

    if (gameState.deck.length < drawCount) {
      reasons.push('Not enough cards remaining in the deck to draw.');
    }

    if (gameState.skipNextDraw && currentPlayerId === playerId && !gameState.pendingDraw) {
      reasons.push('Current player has a skip effect active; drawing is not allowed.');
    }

    const pendingDraw = gameState.pendingDraw;
    if (pendingDraw) {
      if (pendingDraw.playerId !== playerId) {
        reasons.push('Another player must resolve their forced draws first.');
      } else if (drawCount !== pendingDraw.count) {
        reasons.push('Forced draws must match the required draw count.');
      }
    } else if (currentPlayerId && playerId !== currentPlayerId) {
      reasons.push('Only the active player may draw cards when no blame shift is in effect.');
    }

    const pendingBomb = gameState.pendingBomb;
    if (pendingBomb && pendingBomb.playerId === playerId) {
      reasons.push('Player must resolve the pending bomb before drawing again.');
    }

    return { valid: reasons.length === 0, reasons };
  }

  validatePhaseTransition(current: GamePhase, next: GamePhase): ValidationResult {
    if (current === next) {
      return { valid: true, reasons: [] };
    }
    if (RuleValidator.isValidPhaseTransition(current, next)) {
      return { valid: true, reasons: [] };
    }
    return {
      valid: false,
      reasons: [`Invalid phase transition from ${current} to ${next}.`],
    };
  }

  static isValidPhaseTransition(current: GamePhase, next: GamePhase): boolean {
    return RuleValidator.PHASE_TRANSITIONS[current].includes(next);
  }

  private validateTargetedAction(
    context: PlayCardContext,
    reasons: string[],
    options: { requireTargetHand?: boolean } = {},
  ) {
    const { payload = {}, playerId, gameState, card } = context;
    const targetPlayerId = (payload.targetPlayerId ?? payload['target']) as string | undefined;

    if (!targetPlayerId) {
      reasons.push('Target player must be specified for this card.');
      return;
    }

    if (targetPlayerId === playerId) {
      reasons.push('Player cannot target themselves with this action.');
      return;
    }

    const target = this.findPlayer(gameState, targetPlayerId, reasons, 'Target player is not part of the game.');
    if (!target) {
      return;
    }

    if (target.eliminated) {
      reasons.push('Target player is eliminated and cannot be selected.');
    }

    if (options.requireTargetHand && target.hand.length === 0) {
      reasons.push('Target player must have cards in hand for this action.');
    }

    const activePlayers = gameState.players.filter((p) => !p.eliminated);
    if (activePlayers.length < 2) {
      reasons.push('Action requires at least two active players.');
    }

    if (card.type === CardType.BlameShift || card.type === CardType.DoubleBlameShift) {
      const pending = gameState.pendingDraw;
      if (pending && pending.playerId !== targetPlayerId) {
        reasons.push('Another player already has a pending draw that must resolve first.');
      }
    }
  }

  private findPlayer(
    gameState: GameState,
    playerId: string,
    reasons: string[],
    missingMessage = 'Player is not part of the current game.',
  ): Player | undefined {
    const player = gameState.players.find((p) => p.id === playerId);
    if (!player) {
      reasons.push(missingMessage);
    }
    return player;
  }
}
