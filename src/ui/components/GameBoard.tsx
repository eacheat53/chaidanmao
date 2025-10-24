import React, { ComponentProps, useMemo } from 'react';
import { FC } from 'react';
import { GameState } from '../../types';
import { DeckDisplay } from './DeckDisplay';
import { PlayerHand } from './PlayerHand';
import { GameControls } from './GameControls';

export interface GameBoardProps {
  state: GameState;
  currentPlayerId: string | null;
  playableCardIds?: Set<string> | null;
  onPlayCard?: (playerId: string, cardId: string) => void;
  onDrawCard?: (playerId: string) => void;
  onEndTurn?: () => void;
  onRestart?: () => void;
  hideOtherHands?: boolean;
}

export const GameBoard: FC<GameBoardProps> = ({
  state,
  currentPlayerId,
  playableCardIds = null,
  onPlayCard,
  onDrawCard,
  onEndTurn,
  onRestart,
  hideOtherHands = false,
}) => {
  const pendingDrawCount = state.pendingDraw?.count ?? null;

  const handlePlayCard = (playerId: string, cardId: string) => {
    onPlayCard?.(playerId, cardId);
  };

  const playableSet = useMemo(() => playableCardIds ?? null, [playableCardIds]);

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header>
        <h2 style={{ marginBottom: '0.25rem' }}>Bomb Disposal Cat</h2>
        <p style={{ margin: 0 }}>
          Phase: <strong>{state.gamePhase}</strong> | Current player:{' '}
          <strong>{currentPlayerId ?? '—'}</strong>
        </p>
      </header>

      <DeckDisplay
        deckSize={state.deckSize}
        bombProbability={state.bombProbability}
        discardSize={state.discardPile.length}
        pendingDrawCount={pendingDrawCount}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {state.players.map((player) => {
          const handProps: Partial<ComponentProps<typeof PlayerHand>> = {};
          if (onPlayCard) {
            handProps.onPlayCard = handlePlayCard;
          }
          if (player.id === currentPlayerId && playableSet) {
            handProps.playableCardIds = playableSet;
          }
          return (
            <PlayerHand
              key={player.id}
              player={player}
              isCurrent={player.id === currentPlayerId}
              hideCards={hideOtherHands && player.id !== currentPlayerId}
              {...handProps}
            />
          );
        })}
      </div>

      <GameControls
        {...(currentPlayerId && onDrawCard ? { onDraw: () => onDrawCard(currentPlayerId) } : {})}
        {...(onEndTurn ? { onEndTurn } : {})}
        {...(onRestart ? { onRestart } : {})}
        disableDraw={Boolean(state.skipNextDraw && !state.pendingDraw)}
        disableEndTurn={Boolean(state.pendingBomb || state.pendingDraw)}
      />

      <section
        aria-label="game log"
        style={{ maxHeight: '12rem', overflowY: 'auto', borderTop: '1px solid #ddd', paddingTop: '1rem' }}
      >
        <h3 style={{ marginTop: 0 }}>Game Log</h3>
        {state.log.length === 0 ? (
          <p style={{ color: '#666' }}>No actions yet.</p>
        ) : (
          <ol style={{ paddingLeft: '1.25rem' }}>
            {state.log
              .slice(-15)
              .reverse()
              .map((entry) => (
                <li key={`${entry.timestamp}-${entry.message}`}>
                  <span style={{ fontWeight: 600 }}>{entry.playerId ?? 'System'}:</span> {entry.message}
                </li>
              ))}
          </ol>
        )}
      </section>
    </div>
  );
};
