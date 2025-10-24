export enum CardType {
  Bomb = 'BOMB',
  Defuse = 'DEFUSE',
  Predict = 'PREDICT',
  Peek = 'PEEK',
  Demand = 'DEMAND',
  Swap = 'SWAP',
  Shuffle = 'SHUFFLE',
  Skip = 'SKIP',
  Reverse = 'REVERSE',
  BlameShift = 'BLAME_SHIFT',
  DoubleBlameShift = 'DOUBLE_BLAME_SHIFT',
  DrawBottom = 'DRAW_BOTTOM',
}

export const CARD_TYPE_LABELS: Record<CardType, string> = {
  [CardType.Bomb]: 'Bomb',
  [CardType.Defuse]: 'Defuse',
  [CardType.Predict]: 'Predict',
  [CardType.Peek]: 'Peek',
  [CardType.Demand]: 'Demand',
  [CardType.Swap]: 'Swap Hands',
  [CardType.Shuffle]: 'Shuffle',
  [CardType.Skip]: 'Skip Turn',
  [CardType.Reverse]: 'Reverse',
  [CardType.BlameShift]: 'Blame Shift',
  [CardType.DoubleBlameShift]: 'Double Blame Shift',
  [CardType.DrawBottom]: 'Draw Bottom',
};
