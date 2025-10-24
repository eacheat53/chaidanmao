import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardBadge } from '../../src/ui';
import { createCardInstance } from '../../src/cards';
import { CardType } from '../../src/types';

describe('CardBadge component', () => {
  const card = createCardInstance(CardType.Skip, 'skip-test');

  it('invokes click handler when enabled', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<CardBadge card={card} onClick={handleClick} tooltip="Skip turn" />);

    await user.click(screen.getByRole('button', { name: /card skip/i }));
    expect(handleClick).toHaveBeenCalled();
  });

  it('exposes tooltip and drag data', () => {
    const handleDrag = vi.fn();
    render(<CardBadge card={card} onDragStart={handleDrag} tooltip="Skip turn" />);

    const button = screen.getByRole('button', { name: /card skip/i });
    expect(button).toHaveAttribute('title', 'Skip turn');

    const dataTransfer = { setData: vi.fn() } as unknown as DataTransfer;
    fireEvent.dragStart(button, { dataTransfer });
    expect(handleDrag).toHaveBeenCalledWith(card);
    expect(dataTransfer.setData).toHaveBeenCalled();
  });
});
