import {expect} from 'chai';
import {TestPlayer} from '../../TestPlayer';
import {churn} from '../../TestingUtils';
import {testGame} from '../../TestGame';
import {Clarke} from '../../../src/server/cards/ceos/Clarke';
import {assertCanOnlyActOncePerGame} from '@tests/ceos/ceoAssertions';

describe('Clarke', () => {
  let card: Clarke;
  let player: TestPlayer;

  beforeEach(() => {
    card = new Clarke();
    [/* game */, player] = testGame(1);
  });

  it('Can only act once per game', () => {
    assertCanOnlyActOncePerGame(card, player);
  });

  it('Takes action', () => {
    expect(churn(card.action(player), player)).is.undefined;
    expect(player.production.plants).eq(1);
    expect(player.production.heat).eq(1);
    expect(player.plants).eq(5);
    expect(player.heat).eq(5);
  });
});
