import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {CoordinatedRaid} from '../../../src/server/cards/pathfinders/CoordinatedRaid';
import {SelectColony} from '../../../src/server/inputs/SelectColony';
import {ColonyName} from '../../../src/common/colonies/ColonyName';
import {IGame} from '../../../src/server/IGame';
import {TestPlayer} from '../../TestPlayer';
import {Colony} from '../../../src/server/colonies/Colony';
import {ColonyBenefit} from '../../../src/common/colonies/ColonyBenefit';
import {Resource} from '../../../src/common/Resource';
import {runAllActions} from '../../TestingUtils';
import {Units} from '../../../src/common/Units';
import {cast} from '../../../src/common/utils/utils';

export class TestColony extends Colony {
  constructor() {
    super({
      name: 'TestColony' as ColonyName,
      build: {
        description: '',
        type: ColonyBenefit.GAIN_RESOURCES,
        quantity: [3, 3, 3],
        resource: Resource.TITANIUM,
      },
      trade: {
        description: '',
        type: ColonyBenefit.GAIN_RESOURCES,
        quantity: [4, 5, 6, 7, 8, 9, 10],
        resource: Resource.MEGACREDITS,
      },
      colony: {
        description: '',
        type: ColonyBenefit.GAIN_RESOURCES,
        quantity: 7,
        resource: Resource.STEEL,
      }});
  }
}

describe('CoordinatedRaid', () => {
  let card: CoordinatedRaid;
  let player: TestPlayer;
  let player2: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new CoordinatedRaid();
    [game, player, player2] = testGame(2, {
      expansions: {colonies: true},
      customColoniesList: [
        ColonyName.PLUTO,
        ColonyName.TRITON,
        ColonyName.CALLISTO,
        ColonyName.ENCELADUS,
        ColonyName.LUNA,
      ],
    });
    // This shortens the array.
    game.colonies = [game.colonies[0], new TestColony()];
  });

  it('play', () => {
    const colony = game.colonies[1];
    colony.addColony(player2);
    colony.addColony(player2);
    const action = card.play(player);
    const selectColony = cast(action, SelectColony);

    expect(player.stock.asUnits()).deep.eq(Units.EMPTY);
    expect(player2.stock.asUnits()).deep.eq(Units.of({titanium: 6}));

    selectColony.cb(colony);
    runAllActions(game);

    expect(player.stock.asUnits()).deep.eq(Units.of({titanium: 0, steel: 14, megacredits: 6}));
    expect(player2.stock.asUnits()).deep.eq(Units.of({titanium: 6}));
  });

  it('Coordinated Raid ignores Trade Envoys', () => {
    player.colonies.tradeOffset += 2;
    const colony = game.colonies[1];
    colony.addColony(player2);
    const selectColony = cast(card.play(player), SelectColony);

    expect(player.stock.asUnits()).deep.eq(Units.EMPTY);

    selectColony.cb(colony);
    runAllActions(game);

    expect(player.stock.asUnits()).deep.eq(Units.of({titanium: 0, steel: 7, megacredits: 5}));
  });

  it('Can raid a colony tile that was already visited', () => {
    const colony = game.colonies[1];
    colony.trade(player2);
    runAllActions(game);

    const selectColony = cast(card.play(player), SelectColony);
    expect(selectColony.colonies).includes(colony);
    selectColony.cb(colony);
    runAllActions(game);

    expect(colony.visitors).deep.eq([player2.id, player.id]);
  });

  it('Raiding the same colony tile twice', () => {
    player.colonies.increaseFleetSize();
    const colony = game.colonies[1];

    cast(card.play(player), SelectColony).cb(colony);
    runAllActions(game);
    cast(card.play(player), SelectColony).cb(colony);
    runAllActions(game);

    expect(colony.visitors).deep.eq([player.id, player.id]);
    expect(player.colonies.usedTradeFleets).eq(2);
  });
});
