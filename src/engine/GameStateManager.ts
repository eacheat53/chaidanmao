import {
  Card,
  GamePhase,
  GameState,
  PendingBombState,
  PendingDrawState,
  Player,
  TurnOrder,
} from '../types';
import {
  cloneCard,
  cloneCards,
  clonePlayer,
  recalculateDerivedState,
  setDrawFromBottom,
  setPendingBomb,
  setPendingDraw,
  setSkipNextDraw,
  withLogEntry,
} from '../utils/state';
import { serializeGameState, deserializeGameState } from '../utils';
import { RuleValidator } from './RuleValidator';

export interface GameInitializationConfig {
  players: Player[];
  deck: Card[];
  discardPile?: Card[];
  currentPlayerIndex?: number;
  turnOrder?: TurnOrder;
  phase?: GamePhase;
  log?: GameState['log'];
}

type StateUpdater = (state: GameState) => GameState;

type LogDetails = Record<string, unknown> | undefined;

const DEFAULT_STATE: GameState = {
  players: [],
  currentPlayerIndex: 0,
  deck: [],
  discardPile: [],
  turnOrder: 'clockwise',
  bombProbability: 0,
  deckSize: 0,
  gamePhase: 'setup',
  winner: null,
  log: [],
  pendingDraw: null,
  pendingBomb: null,
  skipNextDraw: false,
  drawFromBottom: false,
};

export class GameStateManager {
  private state: GameState;
  private readonly validator = new RuleValidator();

  constructor(initialState?: Partial<GameState>) {
    this.state = recalculateDerivedState({
      ...DEFAULT_STATE,
      ...initialState,
    });
  }

  initialize(config: GameInitializationConfig): GameState {
    const next: GameState = {
      ...this.state,
      players: config.players.map(clonePlayer),
      deck: cloneCards(config.deck),
      discardPile: cloneCards(config.discardPile ?? []),
      currentPlayerIndex: config.currentPlayerIndex ?? 0,
      turnOrder: config.turnOrder ?? 'clockwise',
      gamePhase: config.phase ?? 'setup',
      winner: null,
      log: config.log ? [...config.log] : [],
      pendingDraw: null,
      pendingBomb: null,
      skipNextDraw: false,
      drawFromBottom: false,
    };

    this.state = recalculateDerivedState(next);
    return this.getState();
  }

  getState(): GameState {
    return {
      ...this.state,
      players: this.state.players.map(clonePlayer),
      deck: cloneCards(this.state.deck),
      discardPile: cloneCards(this.state.discardPile),
      log: [...this.state.log],
      pendingDraw: this.state.pendingDraw ? { ...this.state.pendingDraw } : null,
      pendingBomb: this.state.pendingBomb
        ? {
            playerId: this.state.pendingBomb.playerId,
            bombCard: cloneCard(this.state.pendingBomb.bombCard),
          }
        : null,
    };
  }

  update(updater: StateUpdater): GameState {
    this.state = recalculateDerivedState(updater(this.state));
    return this.getState();
  }

  setPlayers(players: Player[]): GameState {
    return this.update((state) => ({
      ...state,
      players: players.map(clonePlayer),
    }));
  }

  setDeck(deck: Card[]): GameState {
    return this.update((state) => ({
      ...state,
      deck: cloneCards(deck),
    }));
  }

  setDiscardPile(discardPile: Card[]): GameState {
    return this.update((state) => ({
      ...state,
      discardPile: cloneCards(discardPile),
    }));
  }

  setCurrentPlayer(index: number): GameState {
    return this.update((state) => ({
      ...state,
      currentPlayerIndex: index,
    }));
  }

  setTurnOrder(order: TurnOrder): GameState {
    return this.update((state) => ({
      ...state,
      turnOrder: order,
    }));
  }

  transitionPhase(nextPhase: GamePhase): GameState {
    if (this.state.gamePhase === nextPhase) {
      return this.getState();
    }
    const validation = this.validator.validatePhaseTransition(this.state.gamePhase, nextPhase);
    if (!validation.valid) {
      throw new Error(validation.reasons.join(' '));
    }
    return this.update((state) => ({
      ...state,
      gamePhase: nextPhase,
    }));
  }

  endGame(winner: Player | null): GameState {
    return this.update((state) => ({
      ...state,
      gamePhase: 'ended',
      winner: winner ? clonePlayer(winner) : null,
    }));
  }

  setWinner(winner: Player | null): GameState {
    return this.update((state) => ({
      ...state,
      winner: winner ? clonePlayer(winner) : null,
    }));
  }

  setPendingDraw(pending: PendingDrawState | null): GameState {
    this.state = setPendingDraw(this.state, pending);
    return this.getState();
  }

  setPendingBomb(pending: PendingBombState | null): GameState {
    this.state = setPendingBomb(this.state, pending);
    return this.getState();
  }

  setSkipNextDraw(skip: boolean): GameState {
    this.state = setSkipNextDraw(this.state, skip);
    return this.getState();
  }

  setDrawFromBottom(value: boolean): GameState {
    this.state = setDrawFromBottom(this.state, value);
    return this.getState();
  }

  log(message: string, playerId?: string, details?: LogDetails): GameState {
    this.state = recalculateDerivedState(withLogEntry(this.state, message, playerId, details));
    return this.getState();
  }

  serialize(): string {
    return serializeGameState(this.state);
  }

  hydrate(payload: string): GameState {
    this.state = recalculateDerivedState(deserializeGameState(payload));
    return this.getState();
  }
}
