import { render, screen, fireEvent } from '@testing-library/react';
import { GameBoard } from '../../src/ui';
import { GameState, CardType } from '../../src/types';
import { createCardInstance } from '../../src/cards';

const createState = (overrides: Partial<GameState> = {}): GameState => ({
  players: [
    {
      id: 'A',
      name: 'Alice',
      hand: [],
      eliminated: false,
      currentAction: null,
    },
    {
      id: 'B',
      name: 'Bob',
      hand: [],
      eliminated: false,
      currentAction: null,
    },
  ],
  currentPlayerIndex: 0,
  deck: [],
  discardPile: [],
  turnOrder: 'clockwise',
  bombProbability: 25,
  deckSize: 10,
  gamePhase: 'playing',
  winner: null,
  log: [],
  pendingDraw: null,
  pendingBomb: null,
  skipNextDraw: false,
  drawFromBottom: false,
  ...overrides,
});

describe('GameBoard component', () => {
  it('renders deck info and players', () => {
    const state = createState({
      players: [
        { id: 'A', name: 'Alice', hand: [], eliminated: false, currentAction: null },
        { id: 'B', name: 'Bob', hand: [], eliminated: true, currentAction: null },
      ],
    });

    render(
      <GameBoard
        state={state}
        currentPlayerId="A"
        playableCardIds={new Set()}
      />, 
    );

    expect(screen.getByText('Bomb Disposal Cat')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Remaining')).toBeInTheDocument();
  });

  it('triggers draw and end turn callbacks', () => {
    const handleDraw = vi.fn();
    const handleEndTurn = vi.fn();
    const skipCard = createCardInstance(CardType.Skip, 'skip-1');
    const state = createState({
      players: [
        { id: 'A', name: 'Alice', hand: [skipCard], eliminated: false, currentAction: null },
        { id: 'B', name: 'Bob', hand: [], eliminated: false, currentAction: null },
      ],
      log: [
        { timestamp: Date.now(), message: 'Turn started', playerId: 'A' },
        { timestamp: Date.now() + 1, message: 'Card played', playerId: 'A' },
      ],
    });

    render(
      <GameBoard
        state={state}
        currentPlayerId="A"
        onDrawCard={handleDraw}
        onEndTurn={handleEndTurn}
        playableCardIds={new Set(['skip-1'])}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /draw card/i }));
    fireEvent.click(screen.getByRole('button', { name: /end turn/i }));

    expect(handleDraw).toHaveBeenCalledWith('A');
    expect(handleEndTurn).toHaveBeenCalled();
    expect(screen.getByText(/Game Log/)).toBeInTheDocument();
  });

  it('can hide other player hands when requested', () => {
    const state = createState({
      players: [
        { id: 'A', name: 'Alice', hand: [createCardInstance(CardType.Skip, 'skip-a')], eliminated: false, currentAction: null },
        { id: 'B', name: 'Bob', hand: [createCardInstance(CardType.Peek, 'peek-b')], eliminated: false, currentAction: null },
      ],
    });

    render(
      <GameBoard
        state={state}
        currentPlayerId="A"
        playableCardIds={new Set(['skip-a'])}
        hideOtherHands
      />,
    );

    expect(screen.getByText('Card 1')).toBeInTheDocument();
  });
});
