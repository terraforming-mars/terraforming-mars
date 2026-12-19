import {expect} from 'chai';
import {CyanobacteriaPods} from '@/server/cards/community/CyanobacteriaPods';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('CyanobacteriaPods', () => {
  let card: CyanobacteriaPods;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new CyanobacteriaPods();
    [game, player] = testGame(1);
  });

  it('Cannot play', () => {
    player.megaCredits = 5;

    expect(card.canPlay(player)).is.false;
  });

  it('play', () => {
    player.megaCredits = 6;

    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);

    expect(player.megaCredits).to.eq(0);
    expect(player.production.plants).to.eq(2);
    expect(player.plants).to.eq(2);
  });
});
