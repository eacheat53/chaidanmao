import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TargetSelector, BombPlacementPrompt, CardSelectionPrompt } from '../../src/ui';
import { createCardInstance } from '../../src/cards';
import { CardType } from '../../src/types';

describe('Action prompt components', () => {
  it('allows selecting a target player', async () => {
    const user = userEvent.setup();
    const handleConfirm = vi.fn();
    render(
      <TargetSelector
        players={[
          { id: 'A', name: 'Alice', hand: [], eliminated: false, currentAction: null },
          { id: 'B', name: 'Bob', hand: [], eliminated: false, currentAction: null },
        ]}
        onConfirm={handleConfirm}
        onCancel={() => undefined}
      />,
    );

    await user.click(screen.getByLabelText('Bob'));
    await user.click(screen.getByRole('button', { name: /confirm/i }));

    expect(handleConfirm).toHaveBeenCalledWith('B');
  });

  it('allows adjusting bomb placement position', async () => {
    const user = userEvent.setup();
    const handleConfirm = vi.fn();
    render(
      <BombPlacementPrompt deckSize={5} onConfirm={handleConfirm} onCancel={() => undefined} />, 
    );

    const slider = screen.getByRole('slider');
    await user.type(slider, '{ArrowLeft}{ArrowLeft}');
    await user.click(screen.getByRole('button', { name: /confirm/i }));

    expect(handleConfirm).toHaveBeenCalled();
  });

  it('allows selecting a card from the target hand', async () => {
    const user = userEvent.setup();
    const cards = [createCardInstance(CardType.Skip, 'skip-1'), createCardInstance(CardType.Peek, 'peek-1')];
    const handleConfirm = vi.fn();
    render(
      <CardSelectionPrompt cards={cards} onConfirm={handleConfirm} onCancel={() => undefined} />, 
    );

    await user.click(screen.getByLabelText(/Card Peek/i));
    await user.click(screen.getByRole('button', { name: /confirm/i }));

    expect(handleConfirm).toHaveBeenCalledWith('peek-1');
  });
});
