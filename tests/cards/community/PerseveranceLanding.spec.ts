import {expect} from 'chai';
import {PerseveranceLanding} from '@/server/cards/community/PerseveranceLanding';
import {IGame} from '@/server/IGame';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {addCity, runAllActions} from '../../TestingUtils';

describe('PerseveranceLanding', () => {
  let card: PerseveranceLanding;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new PerseveranceLanding();
    [game, player] = testGame(1);
  });

  it('play', () => {
    const city = addCity(player);

    player.playCard(card);
    runAllActions(game);
    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    const adjacent = game.board.getAdjacentSpaces(city);

    expect(selectSpace.spaces).to.not.include.members(adjacent);

    const space = selectSpace.spaces[0];
    selectSpace.cb(space);

    expect(space.tile?.tileType).to.eq(TileType.PERSEVERANCE_LANDING);
    expect(space.player).to.eq(player);
  });
});
