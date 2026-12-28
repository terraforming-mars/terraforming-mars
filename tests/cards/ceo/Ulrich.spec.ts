import {expect} from 'chai';
import {maxOutOceans} from '../../TestingUtils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {Ulrich} from '../../../src/server/cards/ceos/Ulrich';
import {assertCanOnlyActOncePerGame} from '@tests/ceos/ceoAssertions';

describe('Ulrich', () => {
  let card: Ulrich;
  let player: TestPlayer;
  let player2: TestPlayer;

  beforeEach(() => {
    card = new Ulrich();
    [/* game */, player, player2] = testGame(2, {expansions: {ceo: true}});
  });

  it('Can act', () => {
    expect(card.canAct(player)).is.true;
  });

  it('Takes action: Some Oceans Placed, 4MC per Ocean', () => {
    const oceansPlaced = 5;
    maxOutOceans(player2, oceansPlaced);
    card.action(player);
    expect(player.megaCredits).eq(oceansPlaced * 4);
  });

  it('Takes action: All oceans placed - gain only 15 M€', () => {
    maxOutOceans(player2);
    card.action(player);
    expect(player.megaCredits).eq(15);
  });

  it('Can only act once per game', () => {
    assertCanOnlyActOncePerGame(card, player);
  });
});
