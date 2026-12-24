import {expect} from 'chai';
import {LaserFactory} from '@/server/cards/community/LaserFactory';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('LaserFactory', () => {
  let card: LaserFactory;
  let player: TestPlayer;

  beforeEach(() => {
    card = new LaserFactory();
    [/* game */, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(player.production.titanium).to.eq(1);
    expect(player.production.heat).to.eq(2);
  });
});
