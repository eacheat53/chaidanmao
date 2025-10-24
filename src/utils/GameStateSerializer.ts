import {
  Card,
  CardEffect,
  CardType,
  GameLogEntry,
  GameState,
  Player,
} from '../types';

interface SerializedCard {
  id: string;
  type: CardType;
  name: string;
  description: string;
  usableBeforeDraw: boolean;
}

interface SerializedPlayer {
  id: string;
  name: string;
  hand: SerializedCard[];
  eliminated: boolean;
  currentAction: Player['currentAction'];
}

interface SerializedPendingDraw {
  playerId: string;
  count: number;
}

interface SerializedPendingBomb {
  playerId: string;
  bombCard: SerializedCard;
}

interface SerializableGameState {
  players: SerializedPlayer[];
  currentPlayerIndex: number;
  deck: SerializedCard[];
  discardPile: SerializedCard[];
  turnOrder: GameState['turnOrder'];
  bombProbability: number;
  deckSize: number;
  gamePhase: GameState['gamePhase'];
  winner: SerializedPlayer | null;
  log: GameLogEntry[];
  pendingDraw: SerializedPendingDraw | null;
  pendingBomb: SerializedPendingBomb | null;
  skipNextDraw: boolean;
  drawFromBottom: boolean;
}

const effectPlaceholder: CardEffect = () => {
  throw new Error('Serialized cards cannot execute effects. Rehydrate from game registry.');
};

const serializeCard = (card: Card): SerializedCard => ({
  id: card.id,
  type: card.type,
  name: card.name,
  description: card.description,
  usableBeforeDraw: card.usableBeforeDraw,
});

const serializePlayer = (player: Player): SerializedPlayer => ({
  id: player.id,
  name: player.name,
  eliminated: player.eliminated,
  currentAction: player.currentAction,
  hand: player.hand.map(serializeCard),
});

const deserializeCard = (card: SerializedCard): Card => ({
  ...card,
  effect: effectPlaceholder,
});

const deserializePlayer = (player: SerializedPlayer): Player => ({
  ...player,
  hand: player.hand.map(deserializeCard),
});

const isCardType = (value: unknown): value is CardType =>
  typeof value === 'string' && (Object.values(CardType) as string[]).includes(value);

const validateSerializedCard = (card: SerializedCard) => {
  if (typeof card.id !== 'string') throw new Error('Invalid card id');
  if (!isCardType(card.type)) throw new Error(`Invalid card type: ${card.type}`);
  if (typeof card.name !== 'string') throw new Error('Invalid card name');
  if (typeof card.description !== 'string') throw new Error('Invalid card description');
  if (typeof card.usableBeforeDraw !== 'boolean') {
    throw new Error('Invalid card usableBeforeDraw flag');
  }
};

const validateSerializedPlayer = (player: SerializedPlayer) => {
  if (typeof player.id !== 'string') throw new Error('Invalid player id');
  if (typeof player.name !== 'string') throw new Error('Invalid player name');
  if (typeof player.eliminated !== 'boolean') throw new Error('Invalid player eliminated flag');
  player.hand.forEach(validateSerializedCard);
};

const validateSerializableState = (state: SerializableGameState) => {
  if (!Array.isArray(state.players)) throw new Error('Invalid players array');
  state.players.forEach(validateSerializedPlayer);

  if (!Array.isArray(state.deck) || !Array.isArray(state.discardPile)) {
    throw new Error('Invalid deck or discard pile');
  }
  state.deck.forEach(validateSerializedCard);
  state.discardPile.forEach(validateSerializedCard);

  if (typeof state.currentPlayerIndex !== 'number') {
    throw new Error('Invalid current player index');
  }
  if (state.turnOrder !== 'clockwise' && state.turnOrder !== 'counterclockwise') {
    throw new Error('Invalid turn order');
  }
  if (typeof state.bombProbability !== 'number') {
    throw new Error('Invalid bomb probability');
  }
  if (typeof state.deckSize !== 'number') {
    throw new Error('Invalid deck size');
  }
  if (!['setup', 'playing', 'ended'].includes(state.gamePhase)) {
    throw new Error('Invalid game phase');
  }
  if (state.winner) {
    validateSerializedPlayer(state.winner);
  }
  if (!Array.isArray(state.log)) {
    throw new Error('Invalid game log');
  }
  state.log.forEach((entry) => {
    if (typeof entry.timestamp !== 'number') throw new Error('Invalid log timestamp');
    if (typeof entry.message !== 'string') throw new Error('Invalid log message');
    if (entry.playerId && typeof entry.playerId !== 'string') {
      throw new Error('Invalid log player id');
    }
  });
  if (state.pendingDraw) {
    if (typeof state.pendingDraw.playerId !== 'string') throw new Error('Invalid pending draw player');
    if (typeof state.pendingDraw.count !== 'number' || state.pendingDraw.count < 0) {
      throw new Error('Invalid pending draw count');
    }
  }
  if (state.pendingBomb) {
    if (typeof state.pendingBomb.playerId !== 'string') throw new Error('Invalid pending bomb player');
    validateSerializedCard(state.pendingBomb.bombCard);
  }
  if (typeof state.skipNextDraw !== 'boolean') throw new Error('Invalid skipNextDraw');
  if (typeof state.drawFromBottom !== 'boolean') throw new Error('Invalid drawFromBottom');
};

export const serializeGameState = (state: GameState): string => {
  const serializable: SerializableGameState = {
    players: state.players.map(serializePlayer),
    currentPlayerIndex: state.currentPlayerIndex,
    deck: state.deck.map(serializeCard),
    discardPile: state.discardPile.map(serializeCard),
    turnOrder: state.turnOrder,
    bombProbability: state.bombProbability,
    deckSize: state.deckSize,
    gamePhase: state.gamePhase,
    winner: state.winner ? serializePlayer(state.winner) : null,
    log: state.log,
    pendingDraw: state.pendingDraw ? { ...state.pendingDraw } : null,
    pendingBomb: state.pendingBomb
      ? {
          playerId: state.pendingBomb.playerId,
          bombCard: serializeCard(state.pendingBomb.bombCard),
        }
      : null,
    skipNextDraw: state.skipNextDraw,
    drawFromBottom: state.drawFromBottom,
  };

  return JSON.stringify(serializable);
};

export const deserializeGameState = (payload: string): GameState => {
  const parsed = JSON.parse(payload) as SerializableGameState;
  validateSerializableState(parsed);

  const players = parsed.players.map(deserializePlayer);
  const winnerFromState = parsed.winner;
  const winner = winnerFromState
    ? players.find((player) => player.id === winnerFromState.id) ?? deserializePlayer(winnerFromState)
    : null;

  return {
    players,
    currentPlayerIndex: parsed.currentPlayerIndex,
    deck: parsed.deck.map(deserializeCard),
    discardPile: parsed.discardPile.map(deserializeCard),
    turnOrder: parsed.turnOrder,
    bombProbability: parsed.bombProbability,
    deckSize: parsed.deckSize,
    gamePhase: parsed.gamePhase,
    winner,
    log: parsed.log.map((entry) => ({ ...entry })),
    pendingDraw: parsed.pendingDraw ? { ...parsed.pendingDraw } : null,
    pendingBomb: parsed.pendingBomb
      ? {
          playerId: parsed.pendingBomb.playerId,
          bombCard: deserializeCard(parsed.pendingBomb.bombCard),
        }
      : null,
    skipNextDraw: parsed.skipNextDraw,
    drawFromBottom: parsed.drawFromBottom,
  };
};
