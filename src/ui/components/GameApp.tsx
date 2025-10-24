import { FC, useEffect, useMemo, useRef, useState } from 'react';
import { GameBoard } from './GameBoard';
import { TargetSelector } from './TargetSelector';
import { BombPlacementPrompt } from './BombPlacementPrompt';
import { CardSelectionPrompt } from './CardSelectionPrompt';
import { useGameEngine } from '../hooks/useGameEngine';
import { GameSetupConfig } from '../../engine/GameEngine';
import { RuleValidator } from '../../engine/RuleValidator';
import { Card, CardType, Player } from '../../types';

export interface GameAppProps {
  setup: GameSetupConfig;
  hideOtherHands?: boolean;
}

type PendingAction =
  | { kind: 'target'; playerId: string; card: Card; targets: Player[] }
  | { kind: 'targetCard'; playerId: string; card: Card; target: Player }
  | { kind: 'bomb'; playerId: string; card: Card; deckSize: number };

export const GameApp: FC<GameAppProps> = ({ setup, hideOtherHands = false }) => {
  const { state, startGame, restart, playCard, drawCard, endTurn } = useGameEngine();
  const validator = useMemo(() => new RuleValidator(), []);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const lastLogTimestamp = useRef<number | null>(null);

  useEffect(() => {
    startGame(setup);
  }, [setup, startGame]);

  const currentPlayer = state?.players[state?.currentPlayerIndex ?? 0]?.id ?? null;

  const playableCardIds = useMemo(() => {
    if (!state || !currentPlayer) {
      return null;
    }
    const player = state.players.find((p) => p.id === currentPlayer);
    if (!player) {
      return null;
    }
    const playable = new Set<string>();
    player.hand.forEach((card) => {
      const context = {
        playerId: player.id,
        card,
        gameState: state,
        phase: 'before-draw' as const,
        currentPlayerId: currentPlayer,
      };
      if (validator.validatePlayCard(context).valid) {
        playable.add(card.id);
      }
    });
    return playable;
  }, [currentPlayer, state, validator]);

  useEffect(() => {
    if (!state || state.log.length === 0) {
      return;
    }
    const lastEntry = state.log[state.log.length - 1];
    if (!lastEntry) {
      return;
    }
    if (lastLogTimestamp.current !== lastEntry.timestamp) {
      setFeedbackMessage(lastEntry.message);
      lastLogTimestamp.current = lastEntry.timestamp;
    }
  }, [state]);

  const findCard = (playerId: string, cardId: string): Card | undefined =>
    state?.players.find((player) => player.id === playerId)?.hand.find((card) => card.id === cardId);

  const handlePlayRequest = (playerId: string, cardId: string) => {
    if (!state) {
      return;
    }
    const card = findCard(playerId, cardId);
    if (!card) {
      return;
    }

    const targetRequiredTypes = new Set<CardType>([
      CardType.Demand,
      CardType.Swap,
      CardType.BlameShift,
      CardType.DoubleBlameShift,
    ]);

    if (targetRequiredTypes.has(card.type)) {
      const targets = state.players.filter((player) => !player.eliminated && player.id !== playerId);
      setPendingAction({ kind: 'target', playerId, card, targets });
      return;
    }

    if (card.type === CardType.Defuse && state.pendingBomb?.playerId === playerId) {
      setPendingAction({ kind: 'bomb', playerId, card, deckSize: state.deck.length });
      return;
    }

    const message = `Play ${card.name}?`;
    if (typeof window === 'undefined' || window.confirm(message)) {
      playCard(playerId, cardId);
    }
  };

  const confirmTarget = (targetPlayerId: string) => {
    if (!state || !pendingAction || pendingAction.kind !== 'target') {
      return;
    }

    const { playerId, card } = pendingAction;
    if (card.type === CardType.Demand) {
      const target = pendingAction.targets.find((player) => player.id === targetPlayerId);
      if (target) {
        setPendingAction({ kind: 'targetCard', playerId, card, target });
      } else {
        setPendingAction(null);
      }
      return;
    }

    playCard(playerId, card.id, { payload: { targetPlayerId } });
    setPendingAction(null);
  };

  const confirmTargetCard = (cardId: string) => {
    if (!pendingAction || pendingAction.kind !== 'targetCard') {
      return;
    }
    playCard(pendingAction.playerId, pendingAction.card.id, {
      payload: { targetPlayerId: pendingAction.target.id, cardId },
    });
    setPendingAction(null);
  };

  const confirmBombPlacement = (position: number) => {
    if (!pendingAction || pendingAction.kind !== 'bomb') {
      return;
    }
    playCard(pendingAction.playerId, pendingAction.card.id, { payload: { position } });
    setPendingAction(null);
  };

  if (!state) {
    return <div>Loading game…</div>;
  }

  return (
    <>
      <GameBoard
        state={state}
        currentPlayerId={currentPlayer}
        playableCardIds={playableCardIds}
        onPlayCard={handlePlayRequest}
        onDrawCard={(playerId) => drawCard(playerId)}
        onEndTurn={endTurn}
        onRestart={restart}
        hideOtherHands={hideOtherHands}
      />
      {feedbackMessage && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '1rem',
            right: '1rem',
            padding: '0.75rem 1rem',
            backgroundColor: '#323232',
            color: '#fff',
            borderRadius: '0.5rem',
            boxShadow: '0 0 10px rgba(0,0,0,0.4)',
          }}
        >
          <span>{feedbackMessage}</span>
          <button type="button" onClick={() => setFeedbackMessage(null)} style={{ marginLeft: '0.75rem' }}>
            Dismiss
          </button>
        </div>
      )}
      {pendingAction?.kind === 'target' && pendingAction.targets.length > 0 && (
        <TargetSelector
          players={pendingAction.targets}
          onConfirm={confirmTarget}
          onCancel={() => setPendingAction(null)}
        />
      )}
      {pendingAction?.kind === 'targetCard' && (
        <CardSelectionPrompt
          cards={pendingAction.target.hand}
          onConfirm={confirmTargetCard}
          onCancel={() => setPendingAction(null)}
          title={`Select a card from ${pendingAction.target.name}`}
        />
      )}
      {pendingAction?.kind === 'bomb' && (
        <BombPlacementPrompt
          deckSize={pendingAction.deckSize}
          onConfirm={confirmBombPlacement}
          onCancel={() => setPendingAction(null)}
        />
      )}
    </>
  );
};
