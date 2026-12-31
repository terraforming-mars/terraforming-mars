import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Resource} from '@/common/Resource';
import {ColonyName} from '@/common/colonies/ColonyName';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {MarsBot} from '@/server/automa/MarsBot';
import {IActionCard} from '@/server/cards/ICard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {Ants} from '@/server/cards/base/Ants';
import {FloatingRefinery} from '@/server/cards/prelude2/FloatingRefinery';
import {Predators} from '@/server/cards/base/Predators';
import {SpecialPermit} from '@/server/cards/prelude2/SpecialPermit';
import {Tardigrades} from '@/server/cards/base/Tardigrades';
import {calculateVictoryPoints} from '@/server/game/calculateVictoryPoints';
import {newProjectCard} from '@/server/createCard';
import {StealResources} from '@/server/deferredActions/StealResources';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectAmount} from '@/server/inputs/SelectAmount';
import {SelectPlayer} from '@/server/inputs/SelectPlayer';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {formatMessage, runAllActions} from '../TestingUtils';
import {setTrack} from './FakeMarsBot';

describe('Cards that attack MarsBot', () => {
  let game: IGame;
  let player: TestPlayer;
  let marsBot: MarsBot;

  beforeEach(() => {
    [game, player] = testGame(1, {automa: {enabled: true}});
    marsBot = game.marsBot!;
    marsBot.megacredits = 10;
  });

  function play(cardName: CardName) {
    const card = newProjectCard(cardName)!;
    player.playCard(card);
    runAllActions(game);
    return card;
  }

  for (const run of [
    {cardName: CardName.SABOTAGE, option: 0, expected: 7},
    {cardName: CardName.SABOTAGE, option: 1, expected: 6},
    {cardName: CardName.SABOTAGE, option: 2, expected: 3},
    {cardName: CardName.VIRUS, option: 1, expected: 5},
  ] as const) {
    it('removes M€ for any resource ' + JSON.stringify(run), () => {
      play(run.cardName);

      cast(player.popWaitingFor(), OrOptions).options[run.option].cb();
      runAllActions(game);

      expect(marsBot.megacredits).eq(run.expected);
    });
  }

  for (const run of [
    {cardName: CardName.HIRED_RAIDERS, option: 0, expected: {steel: 2, megacredits: 0, supply: 8}},
    {cardName: CardName.HIRED_RAIDERS, option: 1, expected: {steel: 0, megacredits: 3, supply: 7}},
  ] as const) {
    it('steals from the M€ supply ' + JSON.stringify(run), () => {
      play(run.cardName);

      cast(player.popWaitingFor(), OrOptions).options[run.option].cb();
      runAllActions(game);

      expect(player.steel).eq(run.expected.steel);
      expect(player.megaCredits).eq(run.expected.megacredits);
      expect(marsBot.megacredits).eq(run.expected.supply);
    });
  }

  for (const run of [
    {cardName: CardName.SABOTAGE, expected: 2},
    {cardName: CardName.HIRED_RAIDERS, expected: 1},
  ] as const) {
    it('preselects taking M€ ' + JSON.stringify(run), () => {
      play(run.cardName);

      const options = cast(player.popWaitingFor(), OrOptions);

      expect(options.toModel(player).initialIdx).eq(run.expected);
    });
  }

  for (const run of [
    {cardName: CardName.ASTEROID_MINING_CONSORTIUM, tag: Tag.SPACE, expected: {asked: true, position: 2, production: {titanium: 2}}},
    {cardName: CardName.ENERGY_TAPPING, tag: Tag.POWER, expected: {asked: false, position: 2, production: {energy: 1}}},
    {cardName: CardName.POWER_SUPPLY_CONSORTIUM, tag: Tag.POWER, expected: {asked: false, position: 2, production: {energy: 1}}},
    {cardName: CardName.HEAT_TRAPPERS, tag: Tag.EARTH, expected: {asked: false, position: 1, production: {energy: 1}}},
  ] as const) {
    it('decreases production by moving a track back ' + JSON.stringify(run), () => {
      setTrack(marsBot, run.tag, 3);
      // The requirements of Power Supply Consortium and Asteroid Mining Consortium.
      player.tagsForTest = {power: 2};
      player.production.override(run.cardName === CardName.ASTEROID_MINING_CONSORTIUM ? {titanium: 1} : {});
      const card = newProjectCard(run.cardName)!;
      expect(card.canPlay(player)).is.not.false;

      play(run.cardName);
      // The player is asked for a target only when they are one too.
      const select = player.popWaitingFor();
      expect(select !== undefined).eq(run.expected.asked);
      if (select !== undefined) {
        cast(select, SelectPlayer).cb(marsBot.player);
        runAllActions(game);
      }

      expect(marsBot.marsBotBoard.trackPosition(run.tag)).eq(run.expected.position);
      expect(player.production.asUnits()).deep.include(run.expected.production);
    });
  }

  for (const run of [
    {cardName: CardName.HIRED_RAIDERS, option: 0, colony: ColonyName.CERES, supply: 10, stored: 3, chosen: 2, expected: {supply: 10, stored: 1, steel: 2}},
    {cardName: CardName.HIRED_RAIDERS, option: 0, colony: ColonyName.CERES, supply: 10, stored: 3, chosen: 0, expected: {supply: 8, stored: 3, steel: 2}},
    {cardName: CardName.HIRED_RAIDERS, option: 0, colony: ColonyName.CERES, supply: 0, stored: 1, chosen: undefined, expected: {supply: 0, stored: 0, steel: 1}},
    {cardName: CardName.SABOTAGE, option: 0, colony: ColonyName.TRITON, supply: 1, stored: 4, chosen: 3, expected: {supply: 1, stored: 1, steel: 0}},
    {cardName: CardName.SABOTAGE, option: 0, colony: ColonyName.LUNA, supply: 0, stored: 4, chosen: undefined, expected: {supply: 0, stored: 0, steel: 0}},
  ] as const) {
    it('takes from the colony storage too ' + JSON.stringify(run), () => {
      marsBot.megacredits = run.supply;
      marsBot.shippingBoard.add(run.colony, run.stored);
      play(run.cardName);

      cast(player.popWaitingFor(), OrOptions).options[run.option].cb();
      runAllActions(game);
      const amount = player.popWaitingFor();
      expect(amount !== undefined).eq(run.chosen !== undefined);
      if (run.chosen !== undefined) {
        cast(amount, SelectAmount).cb(run.chosen);
        runAllActions(game);
      }

      expect(marsBot.megacredits).eq(run.expected.supply);
      expect(marsBot.shippingBoard.get(run.colony)).eq(run.expected.stored);
      expect(player.steel).eq(run.expected.steel);
    });
  }

  for (const run of [
    {cardName: CardName.VIRUS, option: 1, supply: 10, source: 0, expected: {supply: 10, onCard: 0, plants: 0}},
    {cardName: CardName.VIRUS, option: 1, supply: 10, source: 1, expected: {supply: 5, onCard: 2, plants: 0}},
    {cardName: CardName.VIRUS, option: 0, supply: 0, source: undefined, expected: {supply: 0, onCard: 0, plants: 0}},
  ] as const) {
    it("takes the plants on MarsBot's corporation card or its M€ " + JSON.stringify(run), () => {
      marsBot.megacredits = run.supply;
      marsBot.setCorpState('plantResources', 2);
      play(run.cardName);

      cast(player.popWaitingFor(), OrOptions).options[run.option].cb();
      runAllActions(game);
      const source = player.popWaitingFor();
      expect(source !== undefined).eq(run.source !== undefined);
      if (run.source !== undefined) {
        cast(source, OrOptions).options[run.source].cb();
        runAllActions(game);
      }

      expect(marsBot.megacredits).eq(run.expected.supply);
      expect(marsBot.getCorpState('plantResources')).eq(run.expected.onCard);
      expect(player.plants).eq(run.expected.plants);
    });
  }

  for (const run of [
    {supply: 2, onCard: 2, stored: 0, source: undefined, expected: {playable: false, supply: 2, onCard: 2, stored: 0, plants: 0}},
    {supply: 2, onCard: 0, stored: 2, source: undefined, expected: {playable: false, supply: 2, onCard: 0, stored: 2, plants: 0}},
    {supply: 10, onCard: 2, stored: 0, source: undefined, expected: {playable: true, supply: 6, onCard: 2, stored: 0, plants: 4}},
    {supply: 1, onCard: 5, stored: 0, source: undefined, expected: {playable: true, supply: 1, onCard: 1, stored: 0, plants: 4}},
    {supply: 1, onCard: 0, stored: 4, source: undefined, expected: {playable: true, supply: 1, onCard: 0, stored: 0, plants: 4}},
    {supply: 10, onCard: 4, stored: 0, source: 0, expected: {playable: true, supply: 10, onCard: 0, stored: 0, plants: 4}},
    {supply: 10, onCard: 4, stored: 0, source: 1, expected: {playable: true, supply: 6, onCard: 4, stored: 0, plants: 4}},
  ] as const) {
    it("steals all of Special Permit from one of MarsBot's sources " + JSON.stringify(run), () => {
      marsBot.megacredits = run.supply;
      marsBot.setCorpState('plantResources', run.onCard);
      marsBot.shippingBoard.add(ColonyName.GANYMEDE, run.stored);

      expect(new SpecialPermit().bespokeCanPlay(player)).eq(run.expected.playable);
      if (run.expected.playable) {
        play(CardName.SPECIAL_PERMIT);
        cast(player.popWaitingFor(), OrOptions).options[0].cb();
        runAllActions(game);
        const source = player.popWaitingFor();
        expect(source !== undefined).eq(run.source !== undefined);
        if (run.source !== undefined) {
          cast(source, OrOptions).options[run.source].cb();
          runAllActions(game);
        }
      }

      expect(marsBot.megacredits).eq(run.expected.supply);
      expect(marsBot.getCorpState('plantResources')).eq(run.expected.onCard);
      expect(marsBot.shippingBoard.get(ColonyName.GANYMEDE)).eq(run.expected.stored);
      expect(player.plants).eq(run.expected.plants);
      expect(game.someoneHasRemovedOtherPlayersPlants).eq(run.expected.playable);
    });
  }

  it('opens no storage area when the M€ supply pays a removal alone', () => {
    play(CardName.SABOTAGE);

    cast(player.popWaitingFor(), OrOptions).options[0].cb();
    runAllActions(game);

    expect(marsBot.shippingBoard.serialize()).deep.eq({});
  });

  it('splits a steal that is not mandatory between the M€ supply and colony storage', () => {
    marsBot.megacredits = 2;
    marsBot.shippingBoard.add(ColonyName.LUNA, 2);
    game.defer(new StealResources(player, Resource.MEGACREDITS, 3));
    runAllActions(game);

    cast(player.popWaitingFor(), OrOptions).options[0].cb();
    runAllActions(game);
    cast(player.popWaitingFor(), SelectAmount).cb(2);
    runAllActions(game);

    expect(marsBot.megacredits).eq(1);
    expect(marsBot.shippingBoard.get(ColonyName.LUNA)).eq(0);
    expect(player.megaCredits).eq(3);
  });

  function act(card: IActionCard & IProjectCard) {
    player.playedCards.push(card);
    card.action(player);
    runAllActions(game);
    return player.popWaitingFor();
  }

  for (const run of [
    {cardName: CardName.ANTS, colony: ColonyName.ENCELADUS, supply: 10, stored: 0, option: undefined, expected: {supply: 9, stored: 0}},
    {cardName: CardName.ANTS, colony: ColonyName.ENCELADUS, supply: 10, stored: 2, option: 0, expected: {supply: 9, stored: 2}},
    {cardName: CardName.ANTS, colony: ColonyName.ENCELADUS, supply: 10, stored: 2, option: 1, expected: {supply: 10, stored: 1}},
    {cardName: CardName.PREDATORS, colony: ColonyName.MIRANDA, supply: 0, stored: 3, option: undefined, expected: {supply: 0, stored: 2}},
  ] as const) {
    it("takes a card resource from MarsBot's M€ or colony storage " + JSON.stringify(run), () => {
      marsBot.megacredits = run.supply;
      marsBot.shippingBoard.add(run.colony, run.stored);
      const card = cast(newProjectCard(run.cardName), run.cardName === CardName.ANTS ? Ants : Predators);
      expect(card.canAct(player)).is.true;

      const choice = act(card);
      expect(choice !== undefined).eq(run.option !== undefined);
      if (run.option !== undefined) {
        cast(choice, OrOptions).options[run.option].cb();
        runAllActions(game);
      }

      expect(marsBot.megacredits).eq(run.expected.supply);
      expect(marsBot.shippingBoard.get(run.colony)).eq(run.expected.stored);
      expect(card.resourceCount).eq(1);
    });
  }

  it("does not offer Floating Refinery MarsBot's M€ for the floaters it spends itself", () => {
    const card = new FloatingRefinery();

    const choice = act(card);

    expect(choice).is.undefined;
    expect(card.resourceCount).eq(1);
    expect(marsBot.megacredits).eq(10);
  });

  it('cannot take a card resource when MarsBot has no M€ and stores none', () => {
    marsBot.megacredits = 0;

    expect(new Ants().canAct(player)).is.false;
  });

  it('offers no more animals than MarsBot has in either place', () => {
    marsBot.megacredits = 1;
    marsBot.shippingBoard.add(ColonyName.MIRANDA, 1);

    play(CardName.VIRUS);

    const titles = cast(player.popWaitingFor(), OrOptions).options.map((option) => formatMessage(option.title));
    expect(titles).includes.members([
      'Remove 1 M€ from bronze',
      "Remove 1 Animal from MarsBot's Miranda colony storage",
    ]);
  });

  it('preselects MarsBot over a card', () => {
    const tardigrades = new Tardigrades();
    tardigrades.resourceCount = 1;
    player.playedCards.push(tardigrades);

    const options = cast(act(new Ants()), OrOptions);

    expect(options.toModel(player).initialIdx).eq(1);
  });

  it('costs MarsBot no VP when the player sues it', () => {
    // No M€, so MarsBot scores nothing for it either way.
    marsBot.megacredits = 0;
    player.removingPlayers.push(marsBot.player.id);
    play(CardName.LAW_SUIT);

    cast(player.popWaitingFor(), SelectPlayer).cb(marsBot.player);
    runAllActions(game);

    expect(marsBot.player.playedCards.has(CardName.LAW_SUIT)).is.true;
    expect(calculateVictoryPoints(marsBot.player, marsBot).victoryPoints).eq(0);
  });

  for (const run of [
    {position: 0, expected: true},
    {position: 3, expected: false},
  ] as const) {
    it('warns when only the player has titanium production ' + JSON.stringify(run), () => {
      setTrack(marsBot, Tag.SPACE, run.position);
      player.production.override({titanium: 1});
      const card = newProjectCard(CardName.ASTEROID_MINING_CONSORTIUM)!;

      card.canPlay(player);

      expect(card.warnings.has('selfTarget')).eq(run.expected);
    });
  }
});
