import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GameApp } from '../../src/ui';

const baseSetup = {
  players: [
    { id: 'A', name: 'Alice' },
    { id: 'B', name: 'Bob' },
  ],
  shuffle: false,
  random: () => 0,
  startingHandSize: 2,
} as const;

describe('GameApp integration', () => {
  it('renders initial game board and shows current player', async () => {
    render(<GameApp setup={baseSetup} />);

    await waitFor(() => expect(screen.getByText('Bomb Disposal Cat')).toBeInTheDocument());
    expect(screen.getByText(/Current player:/i)).toHaveTextContent('A');
  });

  it('allows ending turn and restarting the game', async () => {
    const user = userEvent.setup();
    render(<GameApp setup={baseSetup} />);

    await waitFor(() => expect(screen.getByRole('button', { name: /end turn/i })).toBeEnabled());

    await user.click(screen.getByRole('button', { name: /end turn/i }));
    expect(screen.getByText(/Current player:/i)).toHaveTextContent('B');

    await user.click(screen.getByRole('button', { name: /restart game/i }));
    await waitFor(() => expect(screen.getByText(/Current player:/i)).toHaveTextContent('A'));
  });
});
