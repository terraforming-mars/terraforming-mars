import {expect} from 'chai';
import {MartianRepublic} from '@/server/cards/community/MartianRepublic';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {PartyName} from '@/common/turmoil/PartyName';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {EmptyBoard} from '../../testing/EmptyBoard';

describe('MartianRepublic', () => {
  let card: MartianRepublic;
  let player: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new MartianRepublic();
    [game, player] = testGame(1, {expansions: {turmoil: true}});
    game.board = EmptyBoard.newInstance();
    turmoil = Turmoil.getTurmoil(game);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(turmoil.getPartyByName(PartyName.MARS).delegates.get(player)).to.eq(2);
    expect(player.megaCredits).to.eq(3);

    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    const space = selectSpace.spaces[0];
    selectSpace.cb(space);

    expect(space.tile?.tileType).to.eq(TileType.CITY);
  });
});
