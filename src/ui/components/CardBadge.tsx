import { FC, DragEvent } from 'react';
import { Card } from '../../types';

export interface CardBadgeProps {
  card: Card;
  onClick?: (card: Card) => void;
  onHover?: (card: Card | null) => void;
  onDragStart?: (card: Card) => void;
  disabled?: boolean;
  highlighted?: boolean;
  tooltip?: string;
}

export const CardBadge: FC<CardBadgeProps> = ({ card, onClick, onHover, onDragStart, disabled, highlighted = false, tooltip }) => {
  const handleClick = () => {
    if (!disabled && onClick) {
      onClick(card);
    }
  };

  const handleMouseEnter = () => {
    onHover?.(card);
  };

  const handleMouseLeave = () => {
    onHover?.(null);
  };

  const handleDragStart = (event: DragEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onDragStart?.(card);
    event.dataTransfer.setData('application/json', JSON.stringify({ cardId: card.id }));
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onDragStart={handleDragStart}
      draggable={!disabled}
      disabled={disabled}
      style={{
        margin: '0.25rem',
        padding: '0.5rem 0.75rem',
        borderRadius: '0.5rem',
        border: highlighted ? '2px solid #3f51b5' : '1px solid #888',
        backgroundColor: disabled ? '#f0f0f0' : highlighted ? '#eef2ff' : '#ffffff',
        cursor: disabled ? 'not-allowed' : 'pointer',
        minWidth: '5rem',
        boxShadow: highlighted ? '0 0 6px rgba(63, 81, 181, 0.6)' : 'none',
        transition: 'transform 0.1s ease',
      }}
      aria-label={`Card ${card.name}`}
      title={tooltip ?? card.description ?? card.name}
    >
      <span style={{ display: 'block', fontWeight: 600 }}>{card.name}</span>
      <span style={{ display: 'block', fontSize: '0.75rem', color: '#666' }}>{card.type}</span>
    </button>
  );
};
