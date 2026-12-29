import {CardName} from '@/common/cards/CardName';
import {Europa} from '@/server/colonies/Europa';
import {newProjectCard} from '@/server/createCard';
import {testGame} from '../TestGame';
import {testRedsCosts} from '../TestingUtils';

describe('Colonies', () => {
  for (const run of [
    {cardName: CardName.RESEARCH_COLONY, expected: 3},
    {cardName: CardName.PIONEER_SETTLEMENT, expected: 3},
    {cardName: CardName.MINORITY_REFUGE, expected: 3},
    {cardName: CardName.HUYGENS_OBSERVATORY, expected: 6}, // Raises TR too
    {cardName: CardName.ICE_MOON_COLONY, expected: 6}, // Places its own ocean too
  ] as const) {
    it('needs M€ for the card and the Reds tax when only Europa is left ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {expansions: {colonies: true, pathfinders: true, turmoil: true}});
      game.colonies = [new Europa()];
      const card = newProjectCard(run.cardName)!;

      testRedsCosts(() => player.canPlay(card), player, card.cost, run.expected);
    });
  }
});
