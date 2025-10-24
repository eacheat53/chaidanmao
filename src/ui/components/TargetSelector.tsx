import { FC, useState } from 'react';
import { Player } from '../../types';

export interface TargetSelectorProps {
  players: Player[];
  onConfirm: (targetPlayerId: string) => void;
  onCancel: () => void;
  title?: string;
}

export const TargetSelector: FC<TargetSelectorProps> = ({ players, onConfirm, onCancel, title = 'Choose a target player' }) => {
  const [selected, setSelected] = useState<string | null>(players[0]?.id ?? null);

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
          minWidth: '18rem',
          boxShadow: '0 0 20px rgba(0,0,0,0.3)',
        }}
      >
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {players.map((player) => (
            <label key={player.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="radio"
                name="target-player"
                value={player.id}
                checked={selected === player.id}
                onChange={() => setSelected(player.id)}
              />
              <span>{player.name}</span>
            </label>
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
