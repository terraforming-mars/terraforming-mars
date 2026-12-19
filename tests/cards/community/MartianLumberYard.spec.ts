import {expect} from 'chai';
import {MartianLumberYard} from '@/server/cards/community/MartianLumberYard';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('MartianLumberYard', () => {
  let card: MartianLumberYard;
  let player: TestPlayer;

  beforeEach(() => {
    card = new MartianLumberYard();
    [/* game */, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(player.production.steel).to.eq(1);
    expect(player.production.plants).to.eq(1);
    expect(player.steel).to.eq(2);
    expect(player.plants).to.eq(3);
  });
});
