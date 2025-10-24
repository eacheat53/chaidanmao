# Bomb Disposal Cat Game - Requirements

## Overview
Bomb Disposal Cat (拆弹猫) is a strategic card game where players must avoid drawing bomb cards while using special action cards to manipulate the deck and other players. Players start with a hand of cards and take turns drawing from a deck that contains bombs. The last player remaining wins.

## Game Mechanics
- Players: 2-6 players
- Cards: 66 total cards in a 6-player game
- Starting: Each player gets 5 cards; 36 cards remain in the deck
- Objective: Avoid drawing bombs and be the last player remaining

## Core Gameplay
- Each turn, players must draw a card
- If a bomb card is drawn without a defuse card, the player is eliminated
- Action cards can be played before drawing to manipulate the game state
- Players can strategically place defused bombs back in the deck

## Card Types and Counts (6-player game)
- Bombs: 5 cards
- Defuse: 8 cards
- Swap Hands: 3 cards
- Demand: 5 cards
- Shuffle: 5 cards
- Skip Turn: 8 cards
- Reverse: 7 cards
- Blame Shift: 6 cards
- Double Blame Shift: 4 cards
- Draw Bottom: 4 cards
- Peek: 5 cards
- Predict: 5 cards

## Specific Card Abilities
- **Predict**: View the position of the next bomb card in the deck
- **Peek**: View the top 3 cards of the deck
- **Demand**: Request a card from another player (they choose which to give)
- **Swap Hands**: Exchange entire hands with another player
- **Shuffle**: Randomize deck order
- **Skip Turn**: Skip your draw phase
- **Reverse**: Skip your draw phase and change turn order
- **Blame Shift**: Skip your draw phase and force another player to draw instead
- **Double Blame Shift**: Skip your draw phase and force another player to draw twice (effects can stack). The designated player can also enter the draw phase by using the "blame" card on the specified player. If player A uses a double "blame" on player B, then player B will need to draw 4 cards.
- **Draw Bottom**: Draw from the bottom of the deck instead
- **Defuse**: Remove a drawn bomb card from play
- **Bomb**: Eliminate player if drawn without defuse card

## User Stories

### As a Player
- I want to draw cards each turn to progress the game
- I want to see the number of remaining cards in the deck
- I want to know the probability of drawing a bomb card
- I want to play action cards before drawing to help my position
- I want to defuse bombs when I draw them
- I want to strategically place defused bombs back in the deck
- I want to see other players' hand sizes and card types
- I want to understand the effect of each card type

### As a Game System
- I need to track each player's hand
- I need to manage the deck and draw pile
- I need to calculate bomb probability based on remaining cards
- I need to enforce turn order
- I need to handle special card effects
- I need to detect win conditions
- I need to properly eliminate players who draw bombs without defuse cards

## Non-Functional Requirements
- The game should support 2-6 players
- The game should clearly display bomb probability
- The game should prevent invalid moves
- The game should be intuitive to learn
- The game should handle all card interactions properly
- The game should have clear win/loss conditions
- The game should maintain game state consistently

## Success Criteria
- Players can successfully play the complete game from start to finish
- All card abilities function as described in the rules
- Bomb probability calculations are accurate
- Turn management works correctly
- Win conditions are properly detected
- Game state remains consistent throughout play
- Players can understand and use all card abilities correctly