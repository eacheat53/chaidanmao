import { FC, useState } from 'react';
import { Card } from '../../types';
import { CardBadge } from './CardBadge';

export interface CardSelectionPromptProps {
  cards: Card[];
  onConfirm: (cardId: string) => void;
  onCancel: () => void;
  title?: string;
}

export const CardSelectionPrompt: FC<CardSelectionPromptProps> = ({ cards, onConfirm, onCancel, title = 'Select a card' }) => {
  const [selected, setSelected] = useState<string | null>(cards[0]?.id ?? null);

  const handleConfirm = () => {
    if (selected) {
      onConfirm(selected);
    }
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
          minWidth: '24rem',
          boxShadow: '0 0 20px rgba(0,0,0,0.3)',
        }}
      >
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
          {cards.map((card) => (
            <CardBadge
              key={card.id}
              card={card}
              highlighted={selected === card.id}
              onClick={() => setSelected(card.id)}
              tooltip={card.description}
            />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" onClick={handleConfirm} disabled={!selected}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};
