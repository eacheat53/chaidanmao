import {
  Card,
  CardType,
  CardEffect,
  CardEffectParams,
  GameState,
} from '../types';
import {
  recalculateDerivedState,
  setDrawFromBottom,
  setPendingBomb,
  setPendingDraw,
  setSkipNextDraw,
  swapHands,
  transferCardBetweenPlayers,
  updatePlayer,
  withLogEntry,
} from '../utils/state';
import { insertCardAtPosition, shuffleDeck } from '../utils/deck';

interface CardBlueprint {
  type: CardType;
  name: string;
  description: string;
  usableBeforeDraw: boolean;
  effectFactory: (card: Card) => CardEffect;
}

const finalize = (
  state: GameState,
  message: string,
  playerId?: string,
  details?: Record<string, unknown>,
) => withLogEntry(recalculateDerivedState(state), message, playerId, details);

const bombEffect = (card: Card): CardEffect => ({ gameState, player }) => {
  const nextState = setPendingBomb(gameState, {
    playerId: player.id,
    bombCard: card,
  });

  return finalize(nextState, 'Bomb drawn – defuse required!', player.id, {
    cardId: card.id,
  });
};

const defuseEffect = (card: Card): CardEffect => ({ gameState, player, payload }) => {
  const pending = gameState.pendingBomb;
  if (!pending || pending.playerId !== player.id) {
    throw new Error('No pending bomb to defuse for this player');
  }

  const position = (() => {
    const raw = (payload as { position?: number } | undefined)?.position;
    if (typeof raw === 'number') {
      if (raw < 0 || raw > gameState.deck.length) {
        throw new Error('Invalid bomb placement position');
      }
      return raw;
    }
    return gameState.deck.length; // default to bottom placement
  })();

  const deck = insertCardAtPosition(gameState.deck, pending.bombCard, position);
  const clearedState: GameState = {
    ...gameState,
    deck,
    pendingBomb: null,
  };

  const actionPayload = { position };
  const stateWithAction = updatePlayer(clearedState, player.id, (current) => ({
    ...current,
    currentAction: {
      type: 'DEFUSE_PLACEMENT',
      payload: actionPayload,
    },
  }));

  return finalize(stateWithAction, 'Bomb defused and reinserted into deck.', player.id, actionPayload);
};

const predictEffect = (): CardEffect => ({ gameState, player }) => {
  const bombIndex = gameState.deck.findIndex((card) => card.type === CardType.Bomb);
  const result = bombIndex >= 0 ? bombIndex : null;

  const stateWithAction = updatePlayer(gameState, player.id, (current) => ({
    ...current,
    currentAction: {
      type: 'PREDICT_RESULT',
      payload: { nextBombIndex: result },
    },
  }));

  const message = result === null
    ? 'Predict reveals no bombs remaining in the deck.'
    : `Predict reveals the next bomb ${result + 1} cards away.`;

  return finalize(stateWithAction, message, player.id, { nextBombIndex: result });
};

const peekEffect = (): CardEffect => ({ gameState, player }) => {
  const topCards = gameState.deck.slice(0, 3).map((card) => ({
    id: card.id,
    type: card.type,
    name: card.name,
  }));

  const stateWithAction = updatePlayer(gameState, player.id, (current) => ({
    ...current,
    currentAction: {
      type: 'PEEK_RESULT',
      payload: { topCards },
    },
  }));

  return finalize(stateWithAction, 'Peek reveals the top cards of the deck.', player.id, {
    topCards,
  });
};

const demandEffect = (): CardEffect => ({ gameState, player, payload }) => {
  const { targetPlayerId, cardId } = (payload || {}) as {
    targetPlayerId?: string;
    cardId?: string;
  };
  if (!targetPlayerId) throw new Error('Demand card requires a target player');
  if (!cardId) throw new Error('Demand card requires a cardId offered by target player');

  const updated = transferCardBetweenPlayers(gameState, targetPlayerId, player.id, cardId);
  return finalize(updated, 'Demand resolves: card received from opponent.', player.id, {
    fromPlayerId: targetPlayerId,
    cardId,
  });
};

const swapEffect = (): CardEffect => ({ gameState, player, payload }) => {
  const { targetPlayerId } = (payload || {}) as { targetPlayerId?: string };
  if (!targetPlayerId) throw new Error('Swap requires a target player');

  const swapped = swapHands(gameState, player.id, targetPlayerId);
  return finalize(swapped, 'Hands swapped between players.', player.id, {
    targetPlayerId,
  });
};

const shuffleEffect = (): CardEffect => ({ gameState, player, payload }) => {
  const randomFn = (payload || {}).random;
  const random = typeof randomFn === 'function' ? (randomFn as () => number) : Math.random;
  const shuffled = {
    ...gameState,
    deck: shuffleDeck(gameState.deck, random),
  };

  return finalize(shuffled, 'Deck shuffled.', player.id);
};

const skipEffect = (): CardEffect => ({ gameState, player }) => {
  const skipped = setSkipNextDraw(gameState, true);
  return finalize(skipped, 'Draw phase skipped.', player.id);
};

const reverseEffect = (): CardEffect => ({ gameState, player }) => {
  const nextOrder = gameState.turnOrder === 'clockwise' ? 'counterclockwise' : 'clockwise';
  const updatedState: GameState = {
    ...gameState,
    turnOrder: nextOrder,
  };
  const skipped = setSkipNextDraw(updatedState, true);
  return finalize(skipped, 'Turn order reversed.', player.id, { turnOrder: nextOrder });
};

const blameShiftEffect = (countIncrement: number): CardEffect => ({ gameState, player, payload }) => {
  const { targetPlayerId } = (payload || {}) as { targetPlayerId?: string };
  if (!targetPlayerId) throw new Error('Blame Shift requires a target player');

  const existing = gameState.pendingDraw;
  const nextCount = existing && existing.playerId === targetPlayerId
    ? existing.count + countIncrement
    : countIncrement;

  const stateWithPending = setPendingDraw(gameState, {
    playerId: targetPlayerId,
    count: nextCount,
  });
  const skipped = setSkipNextDraw(stateWithPending, true);

  return finalize(skipped, 'Draw responsibility shifted.', player.id, {
    targetPlayerId,
    pendingDrawCount: nextCount,
  });
};

const drawBottomEffect = (): CardEffect => ({ gameState, player }) => {
  const updated = setDrawFromBottom(gameState, true);
  return finalize(updated, 'Next draw will come from the bottom.', player.id);
};

const cardBlueprints: Record<CardType, Omit<CardBlueprint, 'effectFactory'> & { effectFactory: (card: Card) => CardEffect }> = {
  [CardType.Bomb]: {
    type: CardType.Bomb,
    name: 'Bomb',
    description: 'Eliminates player unless defused immediately.',
    usableBeforeDraw: false,
    effectFactory: (card) => bombEffect(card),
  },
  [CardType.Defuse]: {
    type: CardType.Defuse,
    name: 'Defuse',
    description: 'Stops a bomb and allows placing it back into the deck.',
    usableBeforeDraw: true,
    effectFactory: (card) => defuseEffect(card),
  },
  [CardType.Predict]: {
    type: CardType.Predict,
    name: 'Predict',
    description: 'Reveal distance to next bomb.',
    usableBeforeDraw: true,
    effectFactory: () => predictEffect(),
  },
  [CardType.Peek]: {
    type: CardType.Peek,
    name: 'Peek',
    description: 'View the top three cards of the deck.',
    usableBeforeDraw: true,
    effectFactory: () => peekEffect(),
  },
  [CardType.Demand]: {
    type: CardType.Demand,
    name: 'Demand',
    description: 'Request a card from another player of their choosing.',
    usableBeforeDraw: true,
    effectFactory: () => demandEffect(),
  },
  [CardType.Swap]: {
    type: CardType.Swap,
    name: 'Swap Hands',
    description: 'Swap your entire hand with another player.',
    usableBeforeDraw: true,
    effectFactory: () => swapEffect(),
  },
  [CardType.Shuffle]: {
    type: CardType.Shuffle,
    name: 'Shuffle',
    description: 'Shuffle the draw deck.',
    usableBeforeDraw: true,
    effectFactory: () => shuffleEffect(),
  },
  [CardType.Skip]: {
    type: CardType.Skip,
    name: 'Skip Turn',
    description: 'Skip your draw phase.',
    usableBeforeDraw: true,
    effectFactory: () => skipEffect(),
  },
  [CardType.Reverse]: {
    type: CardType.Reverse,
    name: 'Reverse',
    description: 'Reverse play direction and skip your draw.',
    usableBeforeDraw: true,
    effectFactory: () => reverseEffect(),
  },
  [CardType.BlameShift]: {
    type: CardType.BlameShift,
    name: 'Blame Shift',
    description: 'Force another player to draw instead of you.',
    usableBeforeDraw: true,
    effectFactory: () => blameShiftEffect(1),
  },
  [CardType.DoubleBlameShift]: {
    type: CardType.DoubleBlameShift,
    name: 'Double Blame Shift',
    description: 'Force another player to draw twice instead of you (stackable).',
    usableBeforeDraw: true,
    effectFactory: () => blameShiftEffect(2),
  },
  [CardType.DrawBottom]: {
    type: CardType.DrawBottom,
    name: 'Draw Bottom',
    description: 'Draw your next card from the bottom of the deck.',
    usableBeforeDraw: true,
    effectFactory: () => drawBottomEffect(),
  },
};

export const CARD_BLUEPRINTS: Record<CardType, CardBlueprint> = cardBlueprints;

export const createCardInstance = (type: CardType, id: string): Card => {
  const blueprint = cardBlueprints[type];
  if (!blueprint) throw new Error(`Unknown card type: ${type}`);

  const card: Card = {
    id,
    type: blueprint.type,
    name: blueprint.name,
    description: blueprint.description,
    usableBeforeDraw: blueprint.usableBeforeDraw,
    effect: (() => {
      let cachedEffect: CardEffect | null = null;
      return (params: CardEffectParams): GameState => {
        if (!cachedEffect) {
          cachedEffect = blueprint.effectFactory(card);
        }
        return cachedEffect(params);
      };
    })(),
  };

  return card;
};
