import { GameEngine, GameStateManager, RuleValidator } from './engine';

export { GameStateManager, RuleValidator };
export const createGameEngine = () => new GameEngine();

if (require.main === module) {
  const engine = createGameEngine();
  engine.bootstrap();
}
