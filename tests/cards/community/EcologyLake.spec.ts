import {expect} from 'chai';
import {EcologyLake} from '@/server/cards/community/EcologyLake';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {assertPlaceOcean} from '../../assertions';

describe('EcologyLake', () => {
  let card: EcologyLake;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new EcologyLake();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    assertPlaceOcean(player, player.popWaitingFor());

    expect(player.plants).to.eq(5);
    expect(player.terraformRating).to.eq(15);
  });
});
