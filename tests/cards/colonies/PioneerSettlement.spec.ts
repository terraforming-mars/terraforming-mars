import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {churn, runAllActions} from '../../TestingUtils';
import {IGame} from '@/server/IGame';
import {PioneerSettlement} from '@/server/cards/colonies/PioneerSettlement';
import {Poseidon} from '@/server/cards/colonies/Poseidon';
import {Luna} from '@/server/colonies/Luna';
import {Triton} from '@/server/colonies/Triton';
import {SelectColony} from '@/server/inputs/SelectColony';
import {Units} from '@/common/Units';
import {cast} from '@/common/utils/utils';

describe('PioneerSettlement', () => {
  let card: PioneerSettlement;
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;
  let luna: Luna;
  let triton: Triton;

  beforeEach(() => {
    card = new PioneerSettlement();
    [game, player, player2] = testGame(2, {expansions: {colonies: true}});
    luna = new Luna();
    triton = new Triton();
    game.colonies = [luna, triton];
  });

  it('Gains the M€ production of Luna before paying for the card', () => {
    player.production.override(Units.of({megacredits: -4}));

    expect(card.canPlay(player)).is.true;
    const selectColony = cast(churn(card.play(player), player), SelectColony);
    expect(selectColony.colonies).deep.eq([luna]);

    selectColony.cb(luna);
    runAllActions(game);

    expect(player.production.megacredits).eq(-4);
  });

  it('With Poseidon at -4 M€ production, does not build on a full Luna', () => {
    luna.colonies = [player2.id, player2.id, player2.id];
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
