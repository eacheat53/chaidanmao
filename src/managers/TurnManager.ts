/**
 * Handles turn sequencing and direction for players.
 */
export class TurnManager {
  private direction: 1 | -1 = 1;
  private playerOrder: string[] = [];
  private currentIndex = 0;
  private blameTarget: { playerId: string; drawCount: number } | null = null;

  initialize(playerIds: string[], startingPlayerId?: string) {
    if (!playerIds.length) {
      throw new Error('Cannot initialize turn manager without players');
    }
    this.playerOrder = [...playerIds];
    if (startingPlayerId) {
      const index = this.playerOrder.indexOf(startingPlayerId);
      if (index === -1) {
        throw new Error('Starting player must exist in player list');
      }
      this.currentIndex = index;
    } else {
      this.currentIndex = 0;
    }
    this.direction = 1;
    this.blameTarget = null;
  }

  reset() {
    this.playerOrder = [];
    this.currentIndex = 0;
    this.direction = 1;
    this.blameTarget = null;
  }

  getCurrentPlayerId(): string | null {
    if (!this.playerOrder.length) return null;
    const id = this.playerOrder[this.currentIndex];
    return id ?? null;
  }

  getCurrentPlayerIndex(): number {
    return this.playerOrder.length ? this.currentIndex : -1;
  }

  getDirection(): 'clockwise' | 'counterclockwise' {
    return this.direction === 1 ? 'clockwise' : 'counterclockwise';
  }

  setDirection(direction: 'clockwise' | 'counterclockwise') {
    this.direction = direction === 'clockwise' ? 1 : -1;
  }

  reverseDirection() {
    this.direction *= -1;
  }

  advance() {
    if (!this.playerOrder.length) return;
    this.currentIndex = this.wrapIndex(this.currentIndex + this.direction);
  }

  skipCurrentTurn() {
    this.advance();
  }

  removePlayer(playerId: string) {
    const index = this.playerOrder.indexOf(playerId);
    if (index === -1) return;
    this.playerOrder.splice(index, 1);
    if (!this.playerOrder.length) {
      this.currentIndex = 0;
      this.blameTarget = null;
      return;
    }

    const removingCurrent = index === this.currentIndex;
    if (index < this.currentIndex) {
      this.currentIndex -= 1;
    }

    if (removingCurrent && this.direction === -1) {
      this.currentIndex -= 1;
    }

    this.currentIndex = this.wrapIndex(this.currentIndex);

    if (this.blameTarget?.playerId === playerId) {
      this.blameTarget = null;
    }
  }

  delegateDrawTo(playerId: string, drawCount: number) {
    if (drawCount <= 0) return;
    if (this.blameTarget && this.blameTarget.playerId === playerId) {
      this.blameTarget.drawCount += drawCount;
      return;
    }
    this.blameTarget = { playerId, drawCount };
  }

  getBlameTarget(): { playerId: string; drawCount: number } | null {
    if (!this.blameTarget) return null;
    return { ...this.blameTarget };
  }

  setBlameTarget(target: { playerId: string; drawCount: number } | null) {
    this.blameTarget = target ? { ...target } : null;
  }

  consumeBlameDraws(count = 1) {
    if (!this.blameTarget) return;
    this.blameTarget.drawCount -= count;
    if (this.blameTarget.drawCount <= 0) {
      this.blameTarget = null;
    }
  }

  clearBlame() {
    this.blameTarget = null;
  }

  setCurrentPlayer(playerId: string) {
    const index = this.playerOrder.indexOf(playerId);
    if (index === -1) {
      throw new Error(`Player ${playerId} not managed by TurnManager`);
    }
    this.currentIndex = index;
  }

  setCurrentPlayerIndex(index: number) {
    if (!this.playerOrder.length) {
      this.currentIndex = 0;
      return;
    }
    this.currentIndex = this.wrapIndex(index);
  }

  getPlayerOrder(): string[] {
    return [...this.playerOrder];
  }

  syncOrder(playerIds: string[], currentPlayerId?: string) {
    const previousCurrent = this.getCurrentPlayerId();
    this.playerOrder = [...playerIds];
    if (!this.playerOrder.length) {
      this.currentIndex = 0;
      this.blameTarget = null;
      return;
    }

    const candidate = currentPlayerId && this.playerOrder.includes(currentPlayerId)
      ? currentPlayerId
      : previousCurrent && this.playerOrder.includes(previousCurrent)
        ? previousCurrent
        : undefined;
    const desiredId = candidate ?? this.playerOrder[0];
    if (!desiredId) {
      this.currentIndex = 0;
      return;
    }
    this.currentIndex = this.playerOrder.indexOf(desiredId);
  }

  private wrapIndex(value: number): number {
    const count = this.playerOrder.length;
    return ((value % count) + count) % count;
  }
}
