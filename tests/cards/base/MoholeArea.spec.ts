import {expect} from 'chai';
import {MoholeArea} from '../../../src/server/cards/base/MoholeArea';
import {testGame} from '../../TestGame';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {TileType} from '../../../src/common/TileType';
import {runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';
import {SpaceType} from '@/common/boards/SpaceType';

describe('MoholeArea', () => {
  it('Should play', () => {
    const card = new MoholeArea();
    const [game, player] = testGame(2);
    card.play(player);
    runAllActions(game);
    const action = cast(player.popWaitingFor(), SelectSpace);
    const space = action.spaces[0];
    action.cb(space);

    expect(space.tile?.tileType).to.eq(TileType.MOHOLE_AREA);
    expect(player.production.heat).to.eq(4);
    expect(space.adjacency?.bonus).eq(undefined);
  });

  it('Ocean space next to Nuclear Zone is only available when affordable', () => {
    const [game, player] = testGame(2, {expansions: {ares: true}});
    const oceanSpace = game.board.getAvailableSpacesForOcean(player)[0];
    const nuclearZoneSpace = game.board.getAdjacentSpaces(oceanSpace).find((s) => s.spaceType === SpaceType.LAND && s.tile === undefined)!;
    nuclearZoneSpace.adjacency = {bonus: [], cost: 2};
    game.simpleAddTile(player, nuclearZoneSpace, {tileType: TileType.NUCLEAR_ZONE});

    player.megaCredits = 1;
    expect(game.board.getAvailableSpacesForType(player, 'ocean')).does.not.include(oceanSpace);

    player.megaCredits = 2;
    expect(game.board.getAvailableSpacesForType(player, 'ocean')).includes(oceanSpace);
  });
});
