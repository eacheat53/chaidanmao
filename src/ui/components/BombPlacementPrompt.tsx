import { FC, useState } from 'react';

export interface BombPlacementPromptProps {
  deckSize: number;
  onConfirm: (position: number) => void;
  onCancel: () => void;
}

export const BombPlacementPrompt: FC<BombPlacementPromptProps> = ({ deckSize, onConfirm, onCancel }) => {
  const [position, setPosition] = useState<number>(deckSize);

  const handleConfirm = () => {
    onConfirm(position);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: '#fff',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          minWidth: '22rem',
          boxShadow: '0 0 20px rgba(0,0,0,0.3)',
        }}
      >
        <h3 style={{ marginTop: 0 }}>Place the defused bomb back into the deck</h3>
        <p style={{ marginTop: 0 }}>Select where the bomb should be inserted (0 = top of deck, {deckSize} = bottom).</p>
        <input
          type="range"
          min={0}
          max={deckSize}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          style={{ width: '100%' }}
        />
        <div style={{ textAlign: 'right', marginTop: '0.5rem', color: '#333' }}>Position: {position}</div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" onClick={handleConfirm}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};
