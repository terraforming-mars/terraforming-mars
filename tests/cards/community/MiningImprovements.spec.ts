import {expect} from 'chai';
import {MiningImprovements} from '@/server/cards/community/MiningImprovements';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('MiningImprovements', () => {
  let card: MiningImprovements;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new MiningImprovements();
    [game, player] = testGame(1);
  });

  it('Cannot play', () => {
    player.megaCredits = 1;

    expect(card.canPlay(player)).is.false;
  });

  it('play', () => {
    player.megaCredits = 2;

    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);

    expect(player.megaCredits).to.eq(0);
    expect(player.production.steel).to.eq(1);
    expect(player.production.titanium).to.eq(1);
  });
});
