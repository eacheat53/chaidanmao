import { render, screen } from '@testing-library/react';
import { DeckDisplay } from '../../src/ui';

describe('DeckDisplay component', () => {
  it('highlights when stacked draws are pending', () => {
    render(
      <DeckDisplay deckSize={20} bombProbability={33.3} discardSize={5} pendingDrawCount={3} />,
    );

    expect(screen.getByText(/stacked draws/i)).toBeInTheDocument();
  });
});
