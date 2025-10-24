# Bomb Disposal Cat Game - Design

## Overview
This document outlines the technical design for implementing the Bomb Disposal Cat (拆弹猫) card game. The design focuses on creating a robust game engine that handles all card mechanics, player interactions, and game state management.

## Architecture

### Game Engine Core
- **GameState Manager**: Central component that maintains the state of the game including players, deck, discard pile, and current turn
- **Card Manager**: Handles card creation, shuffling, drawing, and special card effects
- **Turn Manager**: Controls turn order, validates moves, and handles game progression
- **Rule Validator**: Ensures all actions comply with game rules

### Components Structure
```
BombDisposalCatGame
├── GameEngine
│   ├── GameState
│   ├── PlayerManager
│   ├── DeckManager
│   └── TurnManager
├── Cards
│   ├── CardBase
│   ├── ActionCards
│   │   ├── PredictCard
│   │   ├── PeekCard
│   │   ├── DemandCard
│   │   ├── SwapCard
│   │   ├── ShuffleCard
│   │   ├── SkipCard
│   │   ├── ReverseCard
│   │   ├── BlameShiftCard
│   │   ├── DoubleBlameShiftCard
│   │   ├── DrawBottomCard
│   │   └── DefuseCard
│   └── BombCard
├── UI Components
│   ├── GameBoard
│   ├── PlayerHand
│   ├── DeckDisplay
│   └── GameControls
└── Utilities
    ├── ProbabilityCalculator
    └── GameStateSerializer
```

## Data Models

### Player
```typescript
interface Player {
  id: string;
  name: string;
  hand: Card[];
  eliminated: boolean;
  currentAction: Action | null;
}
```

### Card
```typescript
interface Card {
  id: string;
  type: CardType;
  name: string;
  description: string;
  usableBeforeDraw: boolean;
  effect: (gameState: GameState, player: Player) => GameState;
}
```

### GameState
```typescript
interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  deck: Card[];
  discardPile: Card[];
  turnOrder: 'clockwise' | 'counterclockwise';
  bombProbability: number;
  deckSize: number;
  gamePhase: 'setup' | 'playing' | 'ended';
  winner: Player | null;
  log: GameLogEntry[];
}
```

## Card Implementation Details

### Special Card Effects
- **Predict Card**: Reveals the position of the next bomb in the deck
- **Peek Card**: Shows the top 3 cards of the deck
- **Demand Card**: Allows player to request a card from another player
- **Swap Card**: Exchanges hands between two players
- **Shuffle Card**: Randomizes the deck order
- **Skip Card**: Skips the next draw action
- **Reverse Card**: Changes the turn direction
- **Blame Shift Card**: Shifts the draw action to another player
- **Double Blame Shift Card**: Forces another player to draw twice (stackable)
- **Draw Bottom Card**: Draws from the bottom of the deck instead of top
- **Defuse Card**: Neutralizes a drawn bomb and allows placing it back in the deck
- **Bomb Card**: Eliminates player if drawn without defuse card

## UI/UX Design

### Game Board
- Display of the deck with count and bomb probability
- Visual indicators for turn order
- Player areas showing hand sizes (or full hands depending on privacy settings)
- Game log showing recent actions

### Player Hand
- Visual representation of each card
- Clear indication of which cards can be played before draw
- Drag and drop or click interface for card selection

### Action Confirmation
- Popups or overlays for confirming special card effects
- Target selection for cards that affect other players
- Position selection when placing defused bombs

## Game Logic

### Turn Flow
1. Check for active effects that might change turn order or target
2. Allow player to play action cards from hand (before draw)
3. Force draw action (or delegate to another player if affected by blame shift)
4. Process drawn card:
   - If bomb and no defuse available: eliminate player
   - If bomb and defuse available: activate defuse prompt
   - If action card: add to hand
5. Move turn to next player (respecting turn order changes)

### Bomb Probability Calculation
- Bomb probability = (remaining_bomb_cards / remaining_deck_cards) * 100
- Update after each deck modification

### Stackable Effects
- Track blame shift multipliers
- Apply multipliers to determine actual number of cards to draw

## Technical Considerations

### State Management
- Implement a state machine approach to prevent invalid transitions
- Use immutable state patterns to make game history reversible
- Implement serialization for game saving/loading

### Validation
- Prevent playing cards at incorrect times
- Validate target selection for cards requiring targets
- Prevent actions that would break game rules

### Scalability
- Game state should support 2-6 players
- Card counts should adjust based on player count
- UI should adapt to different player numbers

## Implementation Strategy

### Frontend Technologies
- React with TypeScript for component-based UI
- WebSocket connection for multiplayer synchronization
- CSS Grid or Flexbox for responsive game board layout

### Backend Technologies
- Node.js/Express or Rust/Actix for game server
- WebSocket implementation for real-time updates
- Redis or similar for game session management

### Testing Strategy
- Unit tests for all card effects
- Integration tests for game flow
- End-to-end tests for UI interactions
- Edge case testing for stacked effects and special scenarios

## Game Setup Logic
- Distribute 5 cards to each player at start
- Calculate initial deck composition based on player count
- Set initial bomb probability
- Determine starting player randomly

## Game End Conditions
- Last player remaining wins
- Game ends when deck is empty and all turns completed
- Handle tie conditions if applicable

## Error Handling
- Invalid move detection and correction
- Disconnection handling for multiplayer
- Recovery from game state corruption
- Clear error messages for players