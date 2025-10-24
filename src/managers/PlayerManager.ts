import { Card, Player } from '../types';
import { cloneCard, cloneCards, clonePlayer } from '../utils/state';

export interface PlayerConfig {
  id: string;
  name: string;
  hand?: Card[];
}

/**
 * Maintains player roster and hand management operations.
 */
export class PlayerManager {
  private players: Player[] = [];

  initialize(players: PlayerConfig[]) {
    this.players = players.map((config) => this.createPlayer(config));
  }

  reset() {
    this.players = [];
  }

  registerPlayer(config: PlayerConfig): Player {
    const existing = this.players.find((player) => player.id === config.id);
    if (existing) {
      throw new Error(`Player with id ${config.id} already registered`);
    }
    const player = this.createPlayer(config);
    this.players.push(player);
    return clonePlayer(player);
  }

  getPlayers(): Player[] {
    return this.players.map(clonePlayer);
  }

  getPlayer(playerId: string): Player | undefined {
    const player = this.players.find((item) => item.id === playerId);
    return player ? clonePlayer(player) : undefined;
  }

  getActivePlayers(): Player[] {
    return this.players.filter((player) => !player.eliminated).map(clonePlayer);
  }

  /**
   * Adds cards to a player hand, cloning inputs to avoid shared references.
   */
  drawCards(playerId: string, cards: Card[]): Player {
    const target = this.findPlayer(playerId);
    target.hand.push(...cloneCards(cards));
    return clonePlayer(target);
  }

  drawCard(playerId: string, card: Card): Player {
    return this.drawCards(playerId, [card]);
  }

  playCard(playerId: string, cardId: string): Card {
    const target = this.findPlayer(playerId);
    const index = target.hand.findIndex((card) => card.id === cardId);
    if (index === -1) {
      throw new Error(`Card ${cardId} not found in player ${playerId}'s hand`);
    }
    const [card] = target.hand.splice(index, 1);
    if (!card) {
      throw new Error('Unexpected empty card slot during play');
    }
    return cloneCard(card);
  }

  removeCard(playerId: string, predicate: (card: Card) => boolean): Card | null {
    const target = this.findPlayer(playerId);
    const index = target.hand.findIndex(predicate);
    if (index === -1) return null;
    const [card] = target.hand.splice(index, 1);
    if (!card) {
      throw new Error('Unexpected empty card slot during play');
    }
    return cloneCard(card);
  }

  eliminatePlayer(playerId: string): Player {
    const target = this.findPlayer(playerId);
    target.eliminated = true;
    return clonePlayer(target);
  }

  revivePlayer(playerId: string): Player {
    const target = this.findPlayer(playerId);
    target.eliminated = false;
    return clonePlayer(target);
  }

  setCurrentAction(playerId: string, action: Player['currentAction']): Player {
    const target = this.findPlayer(playerId);
    target.currentAction = action ? { ...action } : null;
    return clonePlayer(target);
  }

  clearCurrentAction(playerId: string): Player {
    return this.setCurrentAction(playerId, null);
  }

  getHand(playerId: string): Card[] {
    const target = this.findPlayer(playerId);
    return cloneCards(target.hand);
  }

  getHandSize(playerId: string): number {
    const target = this.findPlayer(playerId);
    return target.hand.length;
  }

  isEliminated(playerId: string): boolean {
    const target = this.findPlayer(playerId);
    return target.eliminated;
  }

  syncPlayers(players: Player[]) {
    this.players = players.map(clonePlayer);
  }

  private findPlayer(playerId: string): Player {
    const player = this.players.find((item) => item.id === playerId);
    if (!player) {
      throw new Error(`Player ${playerId} not found`);
    }
    return player;
  }

  private createPlayer(config: PlayerConfig): Player {
    return {
      id: config.id,
      name: config.name,
      hand: cloneCards(config.hand ?? []),
      eliminated: false,
      currentAction: null,
    };
  }
}
