import {expect} from 'chai';
import {DecreaseAnyProduction} from '../../src/server/deferredActions/DecreaseAnyProduction';
import {IGame} from '../../src/server/IGame';
import {TestPlayer} from '../TestPlayer';
import {runAllActions} from '../TestingUtils';
import {testGame} from '../TestGame';
import {SelectPlayer} from '../../src/server/inputs/SelectPlayer';
import {Resource} from '../../src/common/Resource';
import {cast} from '@/common/utils/utils';

describe('DecreaseAnyProduction', () => {
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;
  let player3: TestPlayer;
  let decreaseAnyProduction: DecreaseAnyProduction;

  beforeEach(() => {
    [game, player, player2, player3] = testGame(3);
    decreaseAnyProduction = new DecreaseAnyProduction(player, Resource.TITANIUM, {count: 2});
  });

  it('Does nothing with zero targets', () => {
    expect(decreaseAnyProduction.execute()).is.undefined;
    runAllActions(game);
    cast(player.popWaitingFor(), undefined);
  });

  it('automatically if single target', () => {
    player2.production.add(Resource.TITANIUM, 5);

    expect(decreaseAnyProduction.execute()).is.undefined;
    runAllActions(game);

    cast(player.popWaitingFor(), undefined);
    expect(player.production.titanium).to.eq(0);
    expect(player2.production.titanium).to.eq(3);
    expect(player3.production.titanium).to.eq(0);
  });

  it('do not auto select single target is self', () => {
    player.production.add(Resource.TITANIUM, 3);
    const selectPlayer = cast(decreaseAnyProduction.execute(), SelectPlayer);

    expect(selectPlayer.players).deep.eq([player]);

    selectPlayer.cb(selectPlayer.players[0]);

    expect(player.production.titanium).to.eq(1);
    cast(player.popWaitingFor(), undefined);
  });

  it('omits players with some production, but not enough', () => {
    player.production.add(Resource.TITANIUM, 3);
    player2.production.add(Resource.TITANIUM, 1);
    player3.production.add(Resource.TITANIUM, 2);

    const selectPlayer = cast(decreaseAnyProduction.execute(), SelectPlayer);
    runAllActions(game);

    expect(selectPlayer.players).deep.eq([player3, player]);
  });

  for (const run of [
    {production: [3, 2, 0], expected: 'red'}, // The only opponent
    {production: [3, 2, 2], expected: undefined}, // Two opponents
    {production: [3, 0, 0], expected: undefined}, // Only yourself
  ] as const) {
    it('selects a player at the start ' + JSON.stringify(run), () => {
      [player, player2, player3].forEach((p, idx) => p.production.add(Resource.TITANIUM, run.production[idx]));

      const selectPlayer = cast(decreaseAnyProduction.execute(), SelectPlayer);

      expect(selectPlayer.toModel().selected).eq(run.expected);
    });
  }

  it('multiple targets', () => {
    player.production.add(Resource.TITANIUM, 3);
    player2.production.add(Resource.TITANIUM, 2);
    player3.production.add(Resource.TITANIUM, 2);

    const selectPlayer = cast(decreaseAnyProduction.execute(), SelectPlayer);
    runAllActions(game);

    expect(selectPlayer.players).deep.eq([player2, player3, player]);

    selectPlayer.cb(player3);

    expect(player3.production.titanium).to.eq(0);
    cast(player.popWaitingFor(), undefined);
  });
});
