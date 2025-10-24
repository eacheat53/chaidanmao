import { Card } from './Card';
import { Action } from './Action';

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  eliminated: boolean;
  currentAction: Action | null;
}
