import {expect} from 'chai';
import {Microalgae} from '@/server/cards/community/Microalgae';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {assertPlaceOcean} from '../../assertions';

describe('Microalgae', () => {
  let card: Microalgae;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new Microalgae();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    assertPlaceOcean(player, player.popWaitingFor());

    expect(player.production.plants).to.eq(1);
    expect(player.plants).to.eq(2);
    expect(player.terraformRating).to.eq(15);
  });
});
