import {expect} from 'chai';
import {TerrainAcquisition} from '@/server/cards/community/TerrainAcquisition';
import {IGame} from '@/server/IGame';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('TerrainAcquisition', () => {
  let card: TerrainAcquisition;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new TerrainAcquisition();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(player.cardsInHand).has.lengthOf(3);
    expect(player.cardsInHand[0].tags).includes(Tag.BUILDING);
    expect(player.cardsInHand[1].tags).includes(Tag.BUILDING);
    expect(player.cardsInHand[2].tags).includes(Tag.BUILDING);

    const claimed = [];
    for (let i = 0; i < 4; i++) {
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      const space = selectSpace.spaces[0];
      selectSpace.cb(space);
      claimed.push(space);
      runAllActions(game);
    }

    expect(player.popWaitingFor()).is.undefined;
    expect(new Set(claimed).size).to.eq(4);
    for (const space of claimed) {
      expect(space.player).to.eq(player);
      expect(space.tile).is.undefined;
    }
  });
});
