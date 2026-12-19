import {expect} from 'chai';
import {Aristarchus} from '@/server/cards/community/Aristarchus';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('Aristarchus', () => {
  let card: Aristarchus;
  let player: TestPlayer;

  beforeEach(() => {
    card = new Aristarchus();
    [/* game */, player] = testGame(1);
  });

  it('Cannot act', () => {
    player.megaCredits = 1;

    expect(card.canAct(player)).is.false;
  });

  it('action', () => {
    player.megaCredits = 0;

    expect(card.canAct(player)).is.true;

    card.action(player);

    expect(player.megaCredits).to.eq(10);
  });
});
