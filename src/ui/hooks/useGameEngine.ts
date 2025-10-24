import { useCallback, useRef, useState } from 'react';
import { GameEngine, GameSetupConfig, PlayCardOptions, DrawOptions } from '../../engine/GameEngine';
import { GameState } from '../../types';

export interface UseGameEngineResult {
  state: GameState | null;
  startGame: (config: GameSetupConfig) => void;
  restart: () => void;
  playCard: (playerId: string, cardId: string, options?: PlayCardOptions) => void;
  drawCard: (playerId: string, options?: DrawOptions) => void;
  endTurn: () => void;
}

/**
 * React hook that wraps the GameEngine API for UI usage.
 */
export const useGameEngine = (): UseGameEngineResult => {
  const engineRef = useRef<GameEngine>(new GameEngine());
  const [state, setState] = useState<GameState | null>(null);

  const engine = engineRef.current;

  const startGame = useCallback(
    (config: GameSetupConfig) => {
      const next = engine.startGame(config);
      setState(next);
    },
    [engine],
  );

  const restart = useCallback(() => {
    const next = engine.restartGame();
    setState(next);
  }, [engine]);

  const playCard = useCallback(
    (playerId: string, cardId: string, options?: PlayCardOptions) => {
      const next = engine.playCard(playerId, cardId, options);
      setState(next);
    },
    [engine],
  );

  const drawCard = useCallback(
    (playerId: string, options?: DrawOptions) => {
      const next = engine.draw(playerId, options);
      setState(next);
    },
    [engine],
  );

  const endTurn = useCallback(() => {
    const next = engine.endTurn();
    setState(next);
  }, [engine]);

  return {
    state,
    startGame,
    restart,
    playCard,
    drawCard,
    endTurn,
  };
};
