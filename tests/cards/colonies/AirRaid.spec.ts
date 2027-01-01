import {expect} from 'chai';
import {ColonyName} from '@/common/colonies/ColonyName';
import {AirRaid} from '../../../src/server/cards/colonies/AirRaid';
import {Dirigibles} from '../../../src/server/cards/venusNext/Dirigibles';
import {StormCraftIncorporated} from '../../../src/server/cards/colonies/StormCraftIncorporated';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {ICard} from '../../../src/server/cards/ICard';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {testGame} from '../../TestGame';
import {cast} from '../../../src/common/utils/utils';

describe('AirRaid', () => {
  let card: AirRaid;
  let player: TestPlayer;
  let player2: TestPlayer;
  let stormcraftIncorporated: StormCraftIncorporated;

  beforeEach(() => {
    card = new AirRaid();
    [/* game */, player, player2] = testGame(3);

    stormcraftIncorporated = new StormCraftIncorporated();
    player.playedCards.push(stormcraftIncorporated);
  });

  it('Can not play: no floater', () => {
    player2.megaCredits = 5;
    expect(card.canPlay(player)).is.not.true;
  });

  it('Can not play: no opponent has 5+ M€', () => {
    player.addResourceTo(stormcraftIncorporated);
    player2.megaCredits = 4;
    expect(card.canPlay(player)).is.not.true;
  });

  it('Should play - multiple targets', () => {
    player.addResourceTo(stormcraftIncorporated);
    const otherCardWithFloater = new Dirigibles();
    player.playedCards.push(otherCardWithFloater);
    player.addResourceTo(otherCardWithFloater);
    player2.megaCredits = 5;

    card.play(player);
    const option1 = cast(player.game.deferredActions.pop()!.execute(), OrOptions);
    const option2 = cast(player.game.deferredActions.pop()!.execute(), SelectCard<ICard>);

    option1.options[0].cb();
    expect(player2.megaCredits).to.eq(0);
    expect(player.megaCredits).to.eq(5);

    option2.cb([stormcraftIncorporated]);
    expect(stormcraftIncorporated.resourceCount).to.eq(0);
  });

  it('Should play - single target', () => {
    player.addResourceTo(stormcraftIncorporated);
    player2.megaCredits = 5;

    card.play(player);
    const option = cast(player.game.deferredActions.pop()!.execute(), OrOptions);
    expect(option.options).has.lengthOf(1);
    option.options[0].cb();
    player.game.deferredActions.pop()!.execute(); // Remove floater

    expect(stormcraftIncorporated.resourceCount).to.eq(0);
    expect(player2.megaCredits).to.eq(0);
    expect(player.megaCredits).to.eq(5);
  });

  it('Works in solo mode', () => {
    const [/* game */, player] = testGame(1);
    player.playedCards.push(stormcraftIncorporated);
    player.addResourceTo(stormcraftIncorporated);

    expect(card.canPlay(player)).is.true;
  });

  it('Solo mode: grants 5 M€ directly', () => {
    const [soloGame, soloPlayer] = testGame(1);
    const soloCard = new AirRaid();
    const soloStormcraft = new StormCraftIncorporated();
    soloPlayer.playedCards.push(soloStormcraft);
    soloPlayer.addResourceTo(soloStormcraft);
    soloPlayer.megaCredits = 0;

    soloCard.play(soloPlayer);
    runAllActions(soloGame);

    expect(soloPlayer.popWaitingFor()).is.undefined;
    expect(soloPlayer.megaCredits).to.eq(5);
    expect(soloStormcraft.resourceCount).to.eq(0);
  });

  for (const run of [
    {supply: 3, stored: 2, expected: {playable: false, supply: 3, stored: 2, megacredits: 0}},
    {supply: 2, stored: 4, expected: {playable: false, supply: 2, stored: 4, megacredits: 0}},
    {supply: 5, stored: 4, expected: {playable: true, supply: 0, stored: 4, megacredits: 5}},
  ] as const) {
    it("steals all 5 from one of MarsBot's sources " + JSON.stringify(run), () => {
      const [game, player] = testGame(1, {automa: {enabled: true}});
      const marsBot = game.marsBot!;
      marsBot.megacredits = run.supply;
      marsBot.shippingBoard.add(ColonyName.LUNA, run.stored);
      const stormcraft = new StormCraftIncorporated();
      player.playedCards.push(stormcraft);
      player.addResourceTo(stormcraft);

      expect(card.bespokeCanPlay(player)).eq(run.expected.playable);
      if (run.expected.playable) {
        card.play(player);
        runAllActions(game);
        cast(player.popWaitingFor(), OrOptions).options[0].cb();
        runAllActions(game);
        expect(player.popWaitingFor()).is.undefined;
      }

      expect(marsBot.megacredits).eq(run.expected.supply);
      expect(marsBot.shippingBoard.get(ColonyName.LUNA)).eq(run.expected.stored);
      expect(player.megaCredits).eq(run.expected.megacredits);
    });
  }
});
