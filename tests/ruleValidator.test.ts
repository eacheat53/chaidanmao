import { describe, expect, it } from 'vitest';

import { RuleValidator, CardPlayContext } from '../src/rules';
import { createCardInstance } from '../src/cards';
import { CardType, GameState } from '../src/types';
import { recalculateDerivedState } from '../src/utils/state';

const baseState = (overrides: Partial<GameState> = {}): GameState =>
  recalculateDerivedState({
    players: [
      { id: 'A', name: 'Alice', hand: [], eliminated: false, currentAction: null },
      { id: 'B', name: 'Bob', hand: [], eliminated: false, currentAction: null },
    ],
    currentPlayerIndex: 0,
    deck: [createCardInstance(CardType.Defuse, 'defuse-0')],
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

describe('RuleValidator - card play', () => {
  const play = (state: GameState, context: Partial<CardPlayContext>) =>
    RuleValidator.validateCardPlay(state, {
      playerId: 'A',
      timing: 'before_draw',
      card: createCardInstance(CardType.Skip, 'skip'),
      ...context,
    });

  it('prevents eliminated players from acting', () => {
    const state = baseState({
      players: [
        { id: 'A', name: 'Alice', hand: [], eliminated: true, currentAction: null },
        { id: 'B', name: 'Bob', hand: [], eliminated: false, currentAction: null },
      ],
    });
    expect(() =>
      play(state, {
        card: createCardInstance(CardType.Skip, 'skip'),
      }),
    ).toThrow(/eliminated/);
  });

  it('blocks cards that require a target without payload', () => {
    const state = baseState();
    expect(() =>
      play(state, {
        card: createCardInstance(CardType.Demand, 'demand'),
      }),
    ).toThrow(/requires a target/);
  });

  it('blocks demand when target card id missing', () => {
    const cardForTarget = createCardInstance(CardType.Skip, 'skip-target');
    const state = baseState({
      players: [
        { id: 'A', name: 'Alice', hand: [], eliminated: false, currentAction: null },
        { id: 'B', name: 'Bob', hand: [cardForTarget], eliminated: false, currentAction: null },
      ],
    });
    expect(() =>
      play(state, {
        card: createCardInstance(CardType.Demand, 'demand'),
        payload: { targetPlayerId: 'B' },
      }),
    ).toThrow(/requires specifying/);
  });

  it('blocks defuse without pending bomb', () => {
    const state = baseState();
    expect(() =>
      play(state, {
        card: createCardInstance(CardType.Defuse, 'defuse'),
        timing: 'after_draw',
      }),
    ).toThrow(/only be played in response/);
  });

  it('allows defuse with pending bomb', () => {
    const bombState = baseState({
      pendingBomb: {
        playerId: 'A',
        bombCard: createCardInstance(CardType.Bomb, 'bomb'),
      },
    });
    expect(() =>
      play(bombState, {
        card: createCardInstance(CardType.Defuse, 'defuse'),
        timing: 'after_draw',
      }),
    ).not.toThrow();
  });

  it('prevents playing bomb card manually', () => {
    const state = baseState();
    expect(() =>
      play(state, {
        card: createCardInstance(CardType.Bomb, 'bomb'),
      }),
    ).toThrow(/cannot be played manually/);
  });
});

describe('RuleValidator - draw validation', () => {
  it('prevents drawing from empty deck', () => {
    const state = baseState({ deck: [] });
    expect(() => RuleValidator.validateDraw(state, { playerId: 'A' })).toThrow(/empty deck/);
  });

  it('enforces pending draw assignments', () => {
    const state = baseState({ pendingDraw: { playerId: 'B', count: 1 } });
    expect(() => RuleValidator.validateDraw(state, { playerId: 'A' })).toThrow(/not designated/);
  });

  it('allows designated pending draw', () => {
    const state = baseState({ pendingDraw: { playerId: 'A', count: 2 } });
    expect(() => RuleValidator.validateDraw(state, { playerId: 'A' })).not.toThrow();
  });
});

describe('RuleValidator - phase transitions and state', () => {
  it('prevents invalid phase transitions', () => {
    expect(() => RuleValidator.validatePhaseTransition('ended', 'playing')).toThrow();
  });

  it('ensures metadata matches deck metrics', () => {
    const state = baseState();
    const mutated = { ...state, deckSize: state.deck.length + 1 };
    expect(() => RuleValidator.ensureValidState(mutated)).toThrow(/Deck size/);
  });

  it('allows valid metadata', () => {
    const state = baseState();
    expect(() => RuleValidator.ensureValidState(state)).not.toThrow();
  });
});
