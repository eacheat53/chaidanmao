import { FC } from 'react';

export interface DeckDisplayProps {
  deckSize: number;
  bombProbability: number;
  discardSize: number;
  pendingDrawCount?: number | null;
}

export const DeckDisplay: FC<DeckDisplayProps> = ({ deckSize, bombProbability, discardSize, pendingDrawCount }) => {
  const hasStack = (pendingDrawCount ?? 0) > 1;

  return (
    <section
      aria-label="deck information"
      style={{
        border: '1px solid #ccc',
        borderRadius: '0.75rem',
        padding: '1rem',
        backgroundColor: hasStack ? '#fff3cd' : '#f6f6f6',
        minWidth: '14rem',
      }}
    >
    <h3 style={{ marginTop: 0 }}>Deck</h3>
    <dl style={{ margin: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <dt>Remaining</dt>
        <dd>{deckSize}</dd>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <dt>Discarded</dt>
        <dd>{discardSize}</dd>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <dt>Bomb chance</dt>
        <dd>{bombProbability.toFixed(1)}%</dd>
      </div>
      {pendingDrawCount ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c25d00' }}>
          <dt>Pending draws</dt>
          <dd>{pendingDrawCount}</dd>
        </div>
      ) : null}
    </dl>
      {hasStack && <p style={{ marginTop: '0.75rem', color: '#8a5303' }}>Stacked draws in effect!</p>}
    </section>
  );
};
