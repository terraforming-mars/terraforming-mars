import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {MinorityRefuge} from '../../../src/server/cards/colonies/MinorityRefuge';
import {Poseidon} from '../../../src/server/cards/colonies/Poseidon';
import {SelectColony} from '../../../src/server/inputs/SelectColony';
import {ColonyName} from '../../../src/common/colonies/ColonyName';
import {IGame} from '../../../src/server/IGame';
import {TestPlayer} from '../../TestPlayer';
import {churn, runAllActions} from '../../TestingUtils';
import {Units} from '../../../src/common/Units';
import {IColony} from '../../../src/server/colonies/IColony';
import {Luna} from '../../../src/server/colonies/Luna';
import {cast} from '../../../src/common/utils/utils';

describe('MinorityRefuge', () => {
  let card: MinorityRefuge;
  let player: TestPlayer;
  let player2: TestPlayer;
  let game: IGame;
  let triton: IColony;

  beforeEach(() => {
    card = new MinorityRefuge();
    // By choosing 2 players I don't have to pay attention to the first action which
    // removes a colony tile.
    [game, player, player2] = testGame(2, {
      expansions: {colonies: true},
      customColoniesList: [
        ColonyName.TRITON,
        ColonyName.CERES,
        ColonyName.LEAVITT,
        ColonyName.EUROPA,
        ColonyName.GANYMEDE,
      ],
    });
    triton = game.colonies.find((colony) => colony.name === ColonyName.TRITON)!;
  });

  it('canPlay', () => {
    player.production.override(Units.of({megacredits: -4}));
    expect(card.canPlay(player)).is.false;
    player.production.override(Units.of({megacredits: -3}));
    expect(card.canPlay(player)).is.true;
  });

  it('play)', () => {
    expect(player.production.asUnits()).deep.eq(Units.EMPTY);
    const selectColony = cast(churn(card.play(player), player), SelectColony);
    expect(selectColony.colonies).has.length(5);
    expect(selectColony.title).eq('Select colony for Minority Refuge');

    // Gain plant production
    selectColony.cb(triton);

    // Card cost
    expect(player.production.asUnits()).deep.eq(Units.of({megacredits: -2}));
    // Colony bonus
    expect(player.stock.asUnits()).deep.eq(Units.of({titanium: 3}));

    runAllActions(game);
    cast(player.popWaitingFor(), undefined);
  });

  it('can play with low MC production when Luna is in play', () => {
    const luna = new Luna();
    player.production.override(Units.of({megacredits: -4}));
    expect(card.canPlay(player)).is.false;
    game.colonies[0] = luna;
    expect(card.canPlay(player)).is.true;
    const selectColony = cast(churn(card.play(player), player), SelectColony);

    // Gain plant production
    selectColony.cb(luna);

    // Card cost + colony bonus
    expect(player.production.asUnits()).deep.eq(Units.of({megacredits: -4}));

    runAllActions(game);
    cast(player.popWaitingFor(), undefined);
  });

  it('With Poseidon at -4 M€ production, does not build on a full Luna', () => {
    const luna = new Luna();
    luna.colonies = [player2.id, player2.id, player2.id];
    game.colonies = [luna, triton];
    player.playedCards.push(new Poseidon());
    player.production.override(Units.of({megacredits: -4}));

    expect(card.canPlay(player)).is.true;
    const selectColony = cast(churn(card.play(player), player), SelectColony);
    expect(selectColony.colonies).deep.eq([triton]);

    selectColony.cb(triton);
    runAllActions(game);

    expect(player.production.megacredits).eq(-5);
  });
});
