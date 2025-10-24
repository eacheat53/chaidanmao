export interface GameLogEntry {
  timestamp: number;
  message: string;
  playerId?: string;
  details?: Record<string, unknown>;
}
