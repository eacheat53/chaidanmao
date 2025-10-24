import { FC } from 'react';

export interface GameControlsProps {
  onDraw?: () => void;
  onEndTurn?: () => void;
  onRestart?: () => void;
  disableDraw?: boolean;
  disableEndTurn?: boolean;
}

export const GameControls: FC<GameControlsProps> = ({
  onDraw,
  onEndTurn,
  onRestart,
  disableDraw = false,
  disableEndTurn = false,
}) => (
  <section aria-label="game controls" style={{ display: 'flex', gap: '0.75rem' }}>
    <button type="button" onClick={onDraw} disabled={!onDraw || disableDraw}>
      Draw Card
    </button>
    <button type="button" onClick={onEndTurn} disabled={!onEndTurn || disableEndTurn}>
      End Turn
    </button>
    <button type="button" onClick={onRestart} disabled={!onRestart}>
      Restart Game
    </button>
  </section>
);
