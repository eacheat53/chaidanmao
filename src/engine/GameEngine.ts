import { Card, CardType, GameState, Player } from '../types';
import { GameStateManager } from './GameStateManager';
import { TurnManager } from '../managers/TurnManager';
import { PlayerManager, PlayerConfig } from '../managers/PlayerManager';
import { DeckManager } from '../managers/DeckManager';
import { RuleValidator, PlayPhase } from './RuleValidator';
import { recalculateDerivedState, removeCardFromHand, updatePlayer, withLogEntry, setPendingBomb as setPendingBombState } from '../utils/state';
import { drawFromDeck } from '../utils/deck';

export interface PlayerSetup {
  id: string;
  name: string;
}

export interface GameSetupConfig {
  players: PlayerSetup[];
  startingPlayerId?: string;
  shuffle?: boolean;
  random?: () => number;
  startingHandSize?: number;
}

export interface PlayCardOptions {
  phase?: PlayPhase;
  payload?: Record<string, unknown>;
}

export interface DrawOptions {
  count?: number;
}

const DEFAULT_HAND_SIZE = 5;

/**
 * Coordinates core game systems and exposes lifecycle hooks.
 */
export class GameEngine {
  private readonly turnManager = new TurnManager();
  private readonly playerManager = new PlayerManager();
  private readonly deckManager = new DeckManager();
  private readonly gameStateManager = new GameStateManager();
  private readonly validator = new RuleValidator();
  private lastConfig?: GameSetupConfig;

  bootstrap() {
    this.gameStateManager.log('Game engine bootstrapped.');
  }

  /**
   * Starts or restarts a match using the provided configuration. Hands and deck
   * are seeded according to the current balance sheet.
   */
  startGame(config: GameSetupConfig): GameState {
    const { players, shuffle = true, random = Math.random } = config;
    if (players.length < 2) {
      throw new Error('At least two players are required to start the game.');
    }

    this.lastConfig = { ...config };
    const startingHandSize = config.startingHandSize ?? this.getDefaultHandSize(players.length);

    this.playerManager.reset();
    this.deckManager.reset();
    this.turnManager.reset();

    const playerConfigs: PlayerConfig[] = players.map((player) => ({
      id: player.id,
      name: player.name,
      hand: [],
    }));

    this.playerManager.initialize(playerConfigs);
    this.deckManager.initialize(players.length, { shuffle, random });

    const { bombs, nonBombs } = this.partitionBombs(this.deckManager.getDeck());
    this.deckManager.setState(nonBombs, []);

    const { initialPlayers, deckAfterDeal } = this.dealInitialHands(players, startingHandSize, random);
    this.deckManager.setState(deckAfterDeal, []);
    this.reinsertBombs(bombs, random);

    this.playerManager.syncPlayers(initialPlayers);

    const startingPlayerCandidate = config.startingPlayerId ?? initialPlayers[0]?.id ?? players[0]?.id;
    if (!startingPlayerCandidate) {
      throw new Error('Unable to determine starting player.');
    }
    const startingPlayerId = startingPlayerCandidate;
    this.turnManager.initialize(initialPlayers.map((player) => player.id), startingPlayerId);

    const initialState: GameState = recalculateDerivedState({
      players: initialPlayers,
      currentPlayerIndex: initialPlayers.findIndex((player) => player.id === startingPlayerId),
      deck: this.deckManager.getDeck(),
      discardPile: this.deckManager.getDiscardPile(),
      turnOrder: this.turnManager.getDirection(),
      bombProbability: 0,
      deckSize: 0,
      gamePhase: 'playing',
      winner: null,
      log: [],
      pendingDraw: null,
      pendingBomb: null,
      skipNextDraw: false,
      drawFromBottom: false,
    });

    this.gameStateManager.initialize({
      players: initialState.players,
      deck: initialState.deck,
      discardPile: initialState.discardPile,
      currentPlayerIndex: initialState.currentPlayerIndex,
      turnOrder: initialState.turnOrder,
      phase: 'playing',
    });

    this.log('Game started.', startingPlayerId);

    return this.getState();
  }

  restartGame(): GameState {
    if (!this.lastConfig) {
      throw new Error('Game has not been started yet.');
    }
    return this.startGame(this.lastConfig);
  }

  /**
   * Attempts to play a card from a player hand. Validation errors throw so UI
   * can surface an actionable message.
   */
  playCard(playerId: string, cardId: string, options: PlayCardOptions = {}): GameState {
    const state = this.getState();
    const player = state.players.find((p) => p.id === playerId);
    if (!player) {
      throw new Error(`Player ${playerId} is not part of the game.`);
    }

    const card = player.hand.find((handCard) => handCard.id === cardId);
    if (!card) {
      throw new Error(`Card ${cardId} not found in player ${playerId}'s hand.`);
    }

    const phase = options.phase ?? 'before-draw';
    const currentPlayerId = this.turnManager.getCurrentPlayerId();
    const playContext: Parameters<RuleValidator['validatePlayCard']>[0] = {
      playerId,
      card,
      gameState: state,
      phase,
      currentPlayerId,
    };
    if (options.payload) {
      playContext.payload = options.payload;
    }
    const validation = this.validator.validatePlayCard(playContext);

    if (!validation.valid) {
      throw new Error(validation.reasons.join(' '));
    }

    const stateWithoutCard = updatePlayer(state, playerId, (current) => removeCardFromHand(current, card.id));
    const effectParams: Parameters<typeof card.effect>[0] = {
      gameState: stateWithoutCard,
      player: {
        ...player,
        hand: player.hand.filter((handCard) => handCard.id !== cardId),
      },
    };
    if (options.payload) {
      effectParams.payload = options.payload;
    }
    const resultState = card.effect(effectParams);

    const updatedState = this.gameStateManager.update(() => recalculateDerivedState(resultState));
    this.afterStateChange(updatedState);

    if (card.type === CardType.Reverse) {
      this.turnManager.setDirection(updatedState.turnOrder);
    }

    if (card.type === CardType.BlameShift || card.type === CardType.DoubleBlameShift) {
      if (updatedState.pendingDraw) {
        this.turnManager.setBlameTarget({ playerId: updatedState.pendingDraw.playerId, drawCount: updatedState.pendingDraw.count });
      }
    }

    this.log(`${player.name} played ${card.name}.`, playerId);

    return this.getState();
  }

  /**
   * Resolves a draw for a player, handling bottom-draw, stacked blame, and bomb
   * resolution. Throws when the action is not legal.
   */
  draw(playerId: string, options: DrawOptions = {}): GameState {
    const state = this.getState();
    const currentPlayerId = this.turnManager.getCurrentPlayerId();
    const drawCount = options.count ?? (state.pendingDraw?.playerId === playerId ? state.pendingDraw.count : 1);

    const validation = this.validator.validateDraw({
      playerId,
      drawCount,
      gameState: state,
      currentPlayerId,
    });

    if (!validation.valid) {
      throw new Error(validation.reasons.join(' '));
    }

    const fromBottom = state.drawFromBottom;
    const { remaining, drawn } = drawFromDeck(state.deck, drawCount, { fromBottom });

    this.deckManager.setState(remaining, this.deckManager.getDiscardPile());

    let workingState: GameState = {
      ...state,
      deck: remaining,
      drawFromBottom: false,
      skipNextDraw: false,
    };

    if (state.pendingDraw && state.pendingDraw.playerId === playerId) {
      workingState = { ...workingState, pendingDraw: null };
      this.turnManager.setBlameTarget(null);
    }

    let bombDrawn = false;

    drawn.forEach((card) => {
      if (card.type === CardType.Bomb) {
        bombDrawn = true;
        workingState = setPendingBombState(workingState, {
          playerId,
          bombCard: card,
        });
      } else {
        workingState = updatePlayer(workingState, playerId, (current) => ({
          ...current,
          hand: [...current.hand, card],
        }));
      }
    });

    if (bombDrawn) {
      const player = workingState.players.find((p) => p.id === playerId);
      const hasDefuse = player?.hand.some((card) => card.type === CardType.Defuse);
      if (!hasDefuse) {
        workingState = this.eliminatePlayerFromState(workingState, playerId, true);
      }
    }

    const updatedState = this.gameStateManager.update(() => recalculateDerivedState(workingState));
    this.afterStateChange(updatedState);

    this.log(`${playerId} drew ${drawCount} card(s).`, playerId, {
      fromBottom,
      bombDrawn,
    });

    return this.getState();
  }

  /**
   * Ends the active player turn, advancing the turn order while ensuring
   * pending bombs/draws are resolved first.
   */
  endTurn(): GameState {
    const state = this.getState();
    const currentPlayerId = this.turnManager.getCurrentPlayerId();

    if (state.pendingBomb && state.pendingBomb.playerId === currentPlayerId) {
      throw new Error('Current player must resolve the pending bomb before ending turn.');
    }

    if (state.pendingDraw && state.pendingDraw.playerId === currentPlayerId) {
      throw new Error('Current player must resolve pending draws before ending turn.');
    }

    this.turnManager.advance();
    const nextState = this.gameStateManager.update((previous) => ({
      ...previous,
      currentPlayerIndex: this.turnManager.getCurrentPlayerIndex(),
      turnOrder: this.turnManager.getDirection(),
      skipNextDraw: false,
      drawFromBottom: false,
    }));

    this.afterStateChange(nextState);
    this.maybeResolveWinner();

    this.log('Turn ended.', currentPlayerId ?? undefined);

    return this.getState();
  }

  getCurrentPlayerId(): string | null {
    return this.turnManager.getCurrentPlayerId();
  }

  getState(): GameState {
    const baseState = this.gameStateManager.getState();
    const deck = this.deckManager.getDeck();
    return {
      ...baseState,
      players: this.playerManager.getPlayers(),
      deck,
      deckSize: deck.length,
      currentPlayerIndex: this.turnManager.getCurrentPlayerIndex(),
      turnOrder: this.turnManager.getDirection(),
    };
  }

  private afterStateChange(state: GameState) {
    this.playerManager.syncPlayers(state.players);
    this.deckManager.setState(state.deck, state.discardPile);

    const activePlayerIds = state.players.filter((player) => !player.eliminated).map((player) => player.id);
    const currentPlayer = state.players[state.currentPlayerIndex]?.id;
    this.turnManager.syncOrder(activePlayerIds, currentPlayer);
    this.turnManager.setDirection(state.turnOrder);
    this.turnManager.setBlameTarget(state.pendingDraw ? { playerId: state.pendingDraw.playerId, drawCount: state.pendingDraw.count } : null);

    this.maybeResolveWinner();
  }

  private maybeResolveWinner() {
    const state = this.gameStateManager.getState();
    const activePlayers = state.players.filter((player) => !player.eliminated);
    if (activePlayers.length === 1 && state.gamePhase !== 'ended') {
      const winner = activePlayers[0];
      if (winner) {
        this.gameStateManager.endGame(winner);
        this.log(`${winner.name} wins the game!`, winner.id);
      }
    }
  }

  private eliminatePlayerFromState(state: GameState, playerId: string, dueToBomb = false): GameState {
    const updated = updatePlayer(state, playerId, (player) => ({
      ...player,
      eliminated: true,
    }));
    this.turnManager.removePlayer(playerId);
    const message = dueToBomb ? 'Player eliminated by bomb.' : 'Player eliminated.';
    return withLogEntry(updated, message, playerId);
  }

  private dealInitialHands(players: PlayerSetup[], startingHandSize: number, random: () => number) {
    let deck = this.deckManager.getDeck();

    const initialPlayers: Player[] = players.map((player) => ({
      id: player.id,
      name: player.name,
      hand: [],
      eliminated: false,
      currentAction: null,
    }));

    initialPlayers.forEach((player) => {
      const defuseIndex = deck.findIndex((card) => card.type === CardType.Defuse);
      if (defuseIndex >= 0) {
        const [defuse] = deck.splice(defuseIndex, 1);
        if (defuse) {
          player.hand.push(defuse);
        }
      }
    });

    for (let i = 0; i < startingHandSize - 1; i += 1) {
      initialPlayers.forEach((player) => {
        if (!deck.length) {
          return;
        }
        const drawIndex = Math.floor(random() * deck.length);
        const [card] = deck.splice(drawIndex, 1);
        if (!card) {
          return;
        }
        if (card.type === CardType.Bomb) {
          deck.push(card);
          return;
        }
        player.hand.push(card);
      });
    }

    return { initialPlayers, deckAfterDeal: deck };
  }

  /**
   * Provides tuned starting hand sizes per table size.
   */
  private getDefaultHandSize(playerCount: number): number {
    if (playerCount >= 5) {
      return 4;
    }
    return DEFAULT_HAND_SIZE;
  }

  private partitionBombs(deck: Card[]): { bombs: Card[]; nonBombs: Card[] } {
    const bombs: Card[] = [];
    const nonBombs: Card[] = [];
    deck.forEach((card) => {
      if (card.type === CardType.Bomb) {
        bombs.push(card);
      } else {
        nonBombs.push(card);
      }
    });
    return { bombs, nonBombs };
  }

  private reinsertBombs(bombs: Card[], random: () => number) {
    bombs.forEach((bomb) => {
      const position = Math.floor(random() * (this.deckManager.getDeckSize() + 1));
      this.deckManager.insert(bomb, position);
    });
  }

  private log(message: string, playerId?: string, details?: Record<string, unknown>) {
    this.gameStateManager.log(message, playerId, details);
  }
}
