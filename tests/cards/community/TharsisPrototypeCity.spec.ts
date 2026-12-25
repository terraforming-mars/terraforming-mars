import {expect} from 'chai';
import {TharsisPrototypeCity} from '@/server/cards/community/TharsisPrototypeCity';
import {IGame} from '@/server/IGame';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {TileType} from '@/common/TileType';
import {Units} from '@/common/Units';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions, setRulingParty} from '../../TestingUtils';
import {PartyName} from '@/common/turmoil/PartyName';

describe('TharsisPrototypeCity', () => {
  let card: TharsisPrototypeCity;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new TharsisPrototypeCity();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(player.production.megacredits).to.eq(1);
    expect(player.production.energy).to.eq(1);

    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    const space = selectSpace.spaces.find((s) => s.bonus.includes(SpaceBonus.STEEL));
    expect(space).is.not.undefined;
    selectSpace.cb(space!);
    runAllActions(game);

    expect(space!.tile?.tileType).to.eq(TileType.CITY);
    expect(space!.player).to.eq(player);
    expect(player.stock.asUnits()).deep.eq(Units.EMPTY);
  });

  it('Mars First policy still applies', () => {
    [game, player] = testGame(1, {expansions: {turmoil: true}});
    setRulingParty(game, PartyName.MARS, 'mp01');

    card.play(player);
    runAllActions(game);

    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    const space = selectSpace.spaces.find((s) => s.bonus.length === 0);
    expect(space).is.not.undefined;
    selectSpace.cb(space!);
    runAllActions(game);

    expect(player.steel).to.eq(1);
  });
});
