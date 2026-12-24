import {expect} from 'chai';
import {TerraformingMission} from '@/server/cards/community/TerraformingMission';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {assertPlaceOcean} from '../../assertions';

describe('TerraformingMission', () => {
  let card: TerraformingMission;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new TerraformingMission();
    [game, player] = testGame(1);
  });

  it('Cannot play', () => {
    player.megaCredits = 11;

    expect(card.canPlay(player)).is.false;
  });

  it('play', () => {
    player.megaCredits = 12;

    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);

    assertPlaceOcean(player, player.popWaitingFor());
    runAllActions(game);

    expect(player.plants).to.eq(8);
    expect(player.heat).to.eq(8);
    expect(player.megaCredits).to.eq(0);
  });
});
