# Bomb Disposal Cat — Player Guide

## Objective
Stay alive by avoiding bombs in the draw deck. The last player standing wins the game.

## Setup
1. Choose 2–6 players.
2. Shuffle the deck according to the distribution table (see the project README).
3. Deal each player a starting hand (the engine balances this automatically).
4. Each player receives at least one defuse card.

## Turn Structure
1. **Optional actions** – play any number of action cards (Skip, Blame Shift, etc.).
2. **Draw** – unless skipped or redirected, draw one card from the draw pile.
3. **Resolve** – if a bomb is drawn, immediately play a defuse or be eliminated.
4. **End turn** – pass play to the next player respecting turn direction.

## Card Reference
- **Bomb** – eliminates the drawer without a defuse.
- **Defuse** – cancels a bomb and lets you place it back into the deck.
- **Skip** – ignore your draw step.
- **Reverse** – flip turn order.
- **Blame Shift / Double Blame Shift** – force another player to draw (stackable).
- **Demand** – request a card from a target player.
- **Swap** – exchange hands with a target player.
- **Peek / Predict** – preview upcoming cards or the next bomb position.
- **Shuffle** – reorder the deck.
- **Draw Bottom** – draw from the bottom of the deck on your next draw.

Refer to the UI prompts when a card requires targets or bomb placement.
