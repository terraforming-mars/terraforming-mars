import {expect} from 'chai';
import {ColonialOne} from '@/server/cards/community/ColonialOne';
import {IGame} from '@/server/IGame';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectColony} from '@/server/inputs/SelectColony';
import {Luna} from '@/server/colonies/Luna';
import {Triton} from '@/server/colonies/Triton';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('ColonialOne', () => {
  let card: ColonialOne;
  let player: TestPlayer;
  let game: IGame;
  let luna: Luna;
  let triton: Triton;

  beforeEach(() => {
    card = new ColonialOne();
    [game, player] = testGame(2, {expansions: {colonies: true}});
    luna = new Luna();
    triton = new Triton();
    game.colonies = [luna, triton];
  });

  it('Should play', () => {
    player.playCorporationCard(card);
    runAllActions(game);

    expect(card.resourceCount).to.eq(3);
    expect(player.colonies.getFleetSize()).to.eq(2);
  });

  it('Increases a track', () => {
    player.playedCards.push(card);

    const orOptions = cast(card.action(player), OrOptions);
    const selectColony = cast(orOptions.options[0], SelectColony);
    selectColony.cb(luna);

    expect(luna.trackPosition).to.eq(2);
  });

  it('Decreases a track', () => {
    player.playedCards.push(card);

    const orOptions = cast(card.action(player), OrOptions);
    const selectColony = cast(orOptions.options[1], SelectColony);
    selectColony.cb(triton);

    expect(triton.trackPosition).to.eq(0);
  });

  it('Cannot decrease a track below its colonies', () => {
    player.playedCards.push(card);
    luna.colonies.push(player.id);
    triton.colonies.push(player.id);

    const selectColony = cast(card.action(player), SelectColony);

    expect(selectColony.buttonLabel).to.eq('Increase');
  });

  it('Spends a fighter to trade for free', () => {
    player.playedCards.push(card);
    card.resourceCount = 1;

    const orOptions = cast(card.action(player), OrOptions);
    const selectColony = cast(orOptions.options[2], SelectColony);
    selectColony.cb(luna);
    runAllActions(game);

    expect(card.resourceCount).to.eq(0);
    expect(player.megaCredits).to.eq(2);
    expect(luna.visitors).deep.eq([player.id]);
  });
});
