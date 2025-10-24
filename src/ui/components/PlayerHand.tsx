import { FC, useMemo, useState } from 'react';
import { Card, Player } from '../../types';
import { CardBadge } from './CardBadge';

export interface PlayerHandProps {
  player: Player;
  isCurrent?: boolean;
  hideCards?: boolean;
  onPlayCard?: (playerId: string, cardId: string) => void;
  playableCardIds?: Set<string> | null;
}

export const PlayerHand: FC<PlayerHandProps> = ({
  player,
  isCurrent = false,
  hideCards = false,
  onPlayCard,
  playableCardIds = null,
}) => {
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  const hoveredCard = useMemo(() => player.hand.find((card) => card.id === hoveredCardId), [player.hand, hoveredCardId]);

  const handlePlay = (card: Card) => {
    if (onPlayCard) {
      onPlayCard(player.id, card.id);
    }
  };

  const handleHover = (card: Card | null) => {
    setHoveredCardId(card?.id ?? null);
  };

  return (
    <section
      aria-label={`${player.name} hand`}
      style={{
        border: '1px solid #ccc',
        borderRadius: '0.75rem',
        padding: '1rem',
        backgroundColor: isCurrent ? '#fff9e6' : '#ffffff',
        opacity: player.eliminated ? 0.5 : 1,
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <strong>{player.name}</strong>
        <span>{player.eliminated ? 'Eliminated' : `Cards: ${player.hand.length}`}</span>
      </header>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {player.hand.length === 0 && <span style={{ color: '#888' }}>No cards</span>}
        {!hideCards &&
          player.hand.map((card) => (
            <CardBadge
              key={card.id}
              card={card}
              onClick={handlePlay}
              onHover={handleHover}
              disabled={player.eliminated || !isCurrent || !onPlayCard}
              highlighted={Boolean(playableCardIds?.has(card.id))}
            />
          ))}
        {hideCards &&
          player.hand.map((card, index) => (
            <span
              key={card.id}
              style={{
                margin: '0.25rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid #888',
                backgroundColor: '#ececec',
                minWidth: '4rem',
                textAlign: 'center',
              }}
            >
              Card {index + 1}
            </span>
          ))}
      </div>
      {!hideCards && hoveredCard && (
        <p style={{ marginTop: '0.75rem', color: '#444' }}>{hoveredCard.description ?? hoveredCard.name}</p>
      )}
    </section>
  );
};
