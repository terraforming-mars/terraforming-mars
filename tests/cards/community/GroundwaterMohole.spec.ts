import {expect} from 'chai';
import {GroundwaterMohole} from '@/server/cards/community/GroundwaterMohole';
import {IGame} from '@/server/IGame';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {maxOutOceans, runAllActions} from '../../TestingUtils';

describe('GroundwaterMohole', () => {
  let card: GroundwaterMohole;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new GroundwaterMohole();
    [game, player] = testGame(1);
  });

  it('play', () => {
    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);

    expect(player.production.steel).to.eq(1);
    expect(player.heat).to.eq(3);

    const selectSpace = cast(player.popWaitingFor(), SelectSpace);

    expect(selectSpace.spaces).is.not.empty;
    for (const space of selectSpace.spaces) {
      expect(space.bonus).includes(SpaceBonus.STEEL);
    }

    const space = selectSpace.spaces[0];
    selectSpace.cb(space);
    runAllActions(game);

    expect(space.tile?.tileType).to.eq(TileType.OCEAN);
    expect(player.terraformRating).to.eq(15);
  });

  it('Can play when oceans are maxed', () => {
    maxOutOceans(player);

    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);

    expect(player.popWaitingFor()).is.undefined;
    expect(player.production.steel).to.eq(1);
  });
});
