import {expect} from 'chai';
import {GrandLunaAcademy} from '../../../src/server/cards/moon/GrandLunaAcademy';
import {TestPlayer} from '../../TestPlayer';
import {testGame} from '../../TestGame';

describe('GrandLunaAcademy', () => {
  let player: TestPlayer;
  let card: GrandLunaAcademy;

  beforeEach(() => {
    [/* game */, player] = testGame(1, {expansions: {moon: true}});
    card = new GrandLunaAcademy();
  });

  for (const run of [
    {tags: 0, expected: 0},
    {tags: 1, expected: 1},
    {tags: 2, expected: 1},
    {tags: 3, expected: 2},
    {tags: 4, expected: 2},
  ]) {
    it('play ' + JSON.stringify(run), () => {
      player.cardsInHand = [];
      player.tagsForTest = {moon: run.tags};
      card.play(player);
      expect(player.cardsInHand).has.length(run.expected);
    });
  }
});

