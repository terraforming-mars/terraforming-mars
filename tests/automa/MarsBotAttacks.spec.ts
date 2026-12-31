import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {MarsBot} from '@/server/automa/MarsBot';
import {calculateVictoryPoints} from '@/server/game/calculateVictoryPoints';
import {newProjectCard} from '@/server/createCard';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectPlayer} from '@/server/inputs/SelectPlayer';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {runAllActions} from '../TestingUtils';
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
    {cardName: CardName.VIRUS, option: 0, expected: 5},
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
