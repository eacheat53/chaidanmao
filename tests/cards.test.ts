import { describe, expect, it } from 'vitest';

import {
  CardType,
  GameState,
  Player,
} from '../src/types';
import { createCardInstance } from '../src/cards';
import {
  recalculateDerivedState,
} from '../src/utils/state';

const createPlayer = (id: string, hand: ReturnType<typeof createCardInstance>[] = []): Player => ({
  id,
  name: `Player ${id}`,
  hand,
  eliminated: false,
  currentAction: null,
});

const createInitialState = (overrides: Partial<GameState> = {}): GameState => recalculateDerivedState({
  players: [createPlayer('A'), createPlayer('B')],
  currentPlayerIndex: 0,
  deck: [],
  discardPile: [],
  turnOrder: 'clockwise',
  bombProbability: 0,
  deckSize: 0,
  gamePhase: 'playing',
  winner: null,
  log: [],
  pendingDraw: null,
  pendingBomb: null,
  skipNextDraw: false,
  drawFromBottom: false,
  ...overrides,
});

describe('Card Effects', () => {
  it('Bomb sets pending bomb state', () => {
    const bomb = createCardInstance(CardType.Bomb, 'bomb-1');
    const state = createInitialState();
    const result = bomb.effect({ gameState: state, player: state.players[0] });

    expect(result.pendingBomb).toBeTruthy();
    expect(result.pendingBomb?.bombCard.id).toEqual('bomb-1');
    expect(result.pendingBomb?.playerId).toEqual('A');
  });

  it('Defuse reinserts bomb and clears pending bomb', () => {
    const defuse = createCardInstance(CardType.Defuse, 'defuse-1');
    const bomb = createCardInstance(CardType.Bomb, 'bomb-1');
    const state = createInitialState({
      deck: [createCardInstance(CardType.Peek, 'peek-1')],
      pendingBomb: {
        playerId: 'A',
        bombCard: bomb,
      },
    });
    const result = defuse.effect({
      gameState: state,
      player: state.players[0],
      payload: { position: 1 },
    });

    expect(result.pendingBomb).toBeNull();
    expect(result.deck).toHaveLength(2);
    expect(result.deck[1].id).toEqual('bomb-1');
  });

  it('Predict stores next bomb index in player action', () => {
    const predict = createCardInstance(CardType.Predict, 'predict-1');
    const state = createInitialState({
      deck: [
        createCardInstance(CardType.Peek, 'peek-1'),
        createCardInstance(CardType.Bomb, 'bomb-1'),
      ],
    });

    const result = predict.effect({ gameState: state, player: state.players[0] });
    const player = result.players[0];
    expect(player.currentAction?.type).toBe('PREDICT_RESULT');
    expect(player.currentAction?.payload).toEqual({ nextBombIndex: 1 });
  });

  it('Peek stores top cards information for player', () => {
    const peek = createCardInstance(CardType.Peek, 'peek-1');
    const state = createInitialState({
      deck: [
        createCardInstance(CardType.Demand, 'demand-1'),
        createCardInstance(CardType.Defuse, 'defuse-1'),
        createCardInstance(CardType.Skip, 'skip-1'),
      ],
    });

    const result = peek.effect({ gameState: state, player: state.players[0] });
    const player = result.players[0];
    expect(player.currentAction?.type).toBe('PEEK_RESULT');
    expect(player.currentAction?.payload?.topCards).toHaveLength(3);
  });

  it('Demand transfers card from target player', () => {
    const demand = createCardInstance(CardType.Demand, 'demand-1');
    const givingCard = createCardInstance(CardType.Skip, 'skip-1');
    const state = createInitialState({
      players: [
        createPlayer('A'),
        createPlayer('B', [givingCard]),
      ],
    });

    const result = demand.effect({
      gameState: state,
      player: state.players[0],
      payload: { targetPlayerId: 'B', cardId: 'skip-1' },
    });

    const [playerA, playerB] = result.players;
    expect(playerA.hand).toHaveLength(1);
    expect(playerA.hand[0].id).toBe('skip-1');
    expect(playerB.hand).toHaveLength(0);
  });

  it('Swap exchanges hands', () => {
    const swap = createCardInstance(CardType.Swap, 'swap-1');
    const cardA = createCardInstance(CardType.Skip, 'skip-A');
    const cardB = createCardInstance(CardType.Defuse, 'defuse-B');
    const state = createInitialState({
      players: [
        createPlayer('A', [cardA]),
        createPlayer('B', [cardB]),
      ],
    });

    const result = swap.effect({
      gameState: state,
      player: state.players[0],
      payload: { targetPlayerId: 'B' },
    });

    const [playerA, playerB] = result.players;
    expect(playerA.hand[0].id).toBe('defuse-B');
    expect(playerB.hand[0].id).toBe('skip-A');
  });

  it('Shuffle randomises deck using provided random function', () => {
    const shuffle = createCardInstance(CardType.Shuffle, 'shuffle-1');
    const deck = [
      createCardInstance(CardType.Skip, 'skip-1'),
      createCardInstance(CardType.Skip, 'skip-2'),
      createCardInstance(CardType.Skip, 'skip-3'),
    ];
    const state = createInitialState({ deck });

    let idx = 0;
    const predetermined = [0.2, 0.8, 0.4];
    const random = () => {
      const value = predetermined[idx % predetermined.length];
      idx += 1;
      return value;
    };

    const result = shuffle.effect({
      gameState: state,
      player: state.players[0],
      payload: { random },
    });

    expect(result.deck).toHaveLength(3);
    expect(result.deck.map((card) => card.id)).not.toEqual(deck.map((card) => card.id));
  });

  it('Skip sets skipNextDraw flag', () => {
    const skip = createCardInstance(CardType.Skip, 'skip-1');
    const state = createInitialState();
    const result = skip.effect({ gameState: state, player: state.players[0] });

    expect(result.skipNextDraw).toBe(true);
  });

  it('Reverse toggles turn order and skips draw', () => {
    const reverse = createCardInstance(CardType.Reverse, 'reverse-1');
    const state = createInitialState({ turnOrder: 'clockwise' });
    const result = reverse.effect({ gameState: state, player: state.players[0] });

    expect(result.turnOrder).toBe('counterclockwise');
    expect(result.skipNextDraw).toBe(true);
  });

  it('Blame Shift assigns pending draw to target', () => {
    const blame = createCardInstance(CardType.BlameShift, 'blame-1');
    const state = createInitialState();
    const result = blame.effect({
      gameState: state,
      player: state.players[0],
      payload: { targetPlayerId: 'B' },
    });

    expect(result.pendingDraw).toEqual({ playerId: 'B', count: 1 });
    expect(result.skipNextDraw).toBe(true);
  });

  it('Double Blame Shift stacks pending draw count', () => {
    const doubleBlame = createCardInstance(CardType.DoubleBlameShift, 'dbl-1');
    const state = createInitialState({
      pendingDraw: { playerId: 'B', count: 1 },
    });
    const result = doubleBlame.effect({
      gameState: state,
      player: state.players[0],
      payload: { targetPlayerId: 'B' },
    });

    expect(result.pendingDraw).toEqual({ playerId: 'B', count: 3 });
  });

  it('Draw Bottom enables bottom draw flag', () => {
    const drawBottom = createCardInstance(CardType.DrawBottom, 'bottom-1');
    const state = createInitialState({ drawFromBottom: false });
    const result = drawBottom.effect({ gameState: state, player: state.players[0] });

    expect(result.drawFromBottom).toBe(true);
  });
});
