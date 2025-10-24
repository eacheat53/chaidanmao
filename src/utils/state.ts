import { Card, GameState, Player } from '../types';
import { calculateBombProbability } from './probability';

export const cloneCard = (card: Card): Card => ({ ...card });

export const cloneCards = (cards: Card[]): Card[] => cards.map(cloneCard);

export const clonePlayer = (player: Player): Player => ({
  ...player,
  hand: cloneCards(player.hand),
  currentAction: player.currentAction ? { ...player.currentAction } : null,
});

export const recalculateDerivedState = (state: GameState): GameState => ({
  ...state,
  deckSize: state.deck.length,
  bombProbability: calculateBombProbability(state.deck),
});

export const withLogEntry = (
  state: GameState,
  message: string,
  playerId?: string,
  details?: Record<string, unknown>,
): GameState => {
  const entry: GameState['log'][number] = {
    timestamp: Date.now(),
    message,
    ...(playerId !== undefined ? { playerId } : {}),
    ...(details !== undefined ? { details } : {}),
  };
  return {
    ...state,
    log: [...state.log, entry],
  };
};

export const findPlayerIndex = (state: GameState, playerId: string): number => {
  const index = state.players.findIndex((player) => player.id === playerId);
  if (index === -1) throw new Error(`Player ${playerId} not found`);
  return index;
};

export const updatePlayer = (
  state: GameState,
  playerId: string,
  updater: (player: Player) => Player,
): GameState => {
  const index = findPlayerIndex(state, playerId);
  const players = state.players.map(clonePlayer);
  const current = players[index];
  if (!current) {
    throw new Error(`Player ${playerId} not found`);
  }
  players[index] = updater(current);
  return {
    ...state,
    players,
  };
};

export const replacePlayer = (
  state: GameState,
  player: Player,
): GameState => {
  const index = findPlayerIndex(state, player.id);
  const players = state.players.map(clonePlayer);
  if (!players[index]) {
    throw new Error(`Player ${player.id} not found`);
  }
  players[index] = clonePlayer(player);
  return {
    ...state,
    players,
  };
};

export const removeCardFromHand = (player: Player, cardId: string): Player => ({
  ...player,
  hand: player.hand.filter((card) => card.id !== cardId),
});

export const addCardToHand = (player: Player, card: Card): Player => ({
  ...player,
  hand: [...player.hand, cloneCard(card)],
});

export const transferCardBetweenPlayers = (
  state: GameState,
  fromPlayerId: string,
  toPlayerId: string,
  cardId: string,
): GameState => {
  const fromIndex = findPlayerIndex(state, fromPlayerId);
  const toIndex = findPlayerIndex(state, toPlayerId);
  const players = state.players.map(clonePlayer);
  const fromPlayer = players[fromIndex];
  const toPlayer = players[toIndex];
  if (!fromPlayer || !toPlayer) {
    throw new Error('Transfer targets not found');
  }
  const card = fromPlayer.hand.find((item) => item.id === cardId);
  if (!card) {
    throw new Error(`Card ${cardId} not found in player ${fromPlayerId}'s hand`);
  }
  fromPlayer.hand = fromPlayer.hand.filter((item) => item.id !== cardId);
  toPlayer.hand = [...toPlayer.hand, cloneCard(card)];

  return {
    ...state,
    players,
  };
};

export const setPendingDraw = (
  state: GameState,
  payload: GameState['pendingDraw'],
): GameState => ({
  ...state,
  pendingDraw: payload ? { ...payload } : null,
});

export const setPendingBomb = (
  state: GameState,
  payload: GameState['pendingBomb'],
): GameState => ({
  ...state,
  pendingBomb: payload
    ? {
        playerId: payload.playerId,
        bombCard: cloneCard(payload.bombCard),
      }
    : null,
});

export const setSkipNextDraw = (state: GameState, skip: boolean): GameState => ({
  ...state,
  skipNextDraw: skip,
});

export const setDrawFromBottom = (state: GameState, value: boolean): GameState => ({
  ...state,
  drawFromBottom: value,
});

export const swapHands = (
  state: GameState,
  aPlayerId: string,
  bPlayerId: string,
): GameState => {
  const aIndex = findPlayerIndex(state, aPlayerId);
  const bIndex = findPlayerIndex(state, bPlayerId);
  const players = state.players.map(clonePlayer);
  const aPlayer = players[aIndex];
  const bPlayer = players[bIndex];
  if (!aPlayer || !bPlayer) {
    throw new Error('Swap participants not found');
  }
  const aHand = cloneCards(aPlayer.hand);
  const bHand = cloneCards(bPlayer.hand);
  aPlayer.hand = bHand;
  bPlayer.hand = aHand;
  return {
    ...state,
    players,
  };
};

export const eliminatePlayer = (state: GameState, playerId: string): GameState => {
  const players = state.players.map(clonePlayer);
  const index = findPlayerIndex(state, playerId);
  const target = players[index];
  if (!target) {
    throw new Error(`Player ${playerId} not found`);
  }
  target.eliminated = true;
  return {
    ...state,
    players,
  };
};
