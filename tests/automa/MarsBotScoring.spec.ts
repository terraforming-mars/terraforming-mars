import {expect} from 'chai';
import {SpaceType} from '@/common/boards/SpaceType';
import {CardName} from '@/common/cards/CardName';
import {TileType} from '@/common/TileType';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotScoring} from '@/server/automa/MarsBotScoring';
import {Banker} from '@/server/awards/Banker';
import {Thermalist} from '@/server/awards/Thermalist';
import {Space} from '@/server/boards/Space';
import {Mayor} from '@/server/milestones/Mayor';
import {Terraformer} from '@/server/milestones/Terraformer';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {testGame} from '../TestGame';
import {fakeMarsBot} from './FakeMarsBot';

/** Builds a fake MarsBot on a 2-player game, scoring each award from `awardValues`. */
function setup(fields: Partial<IMarsBot> = {}, awardValues: Record<string, number> = {}) {
  const [game, human, botPlayer] = testGame(2, {expansions: {turmoil: true}});
  const marsBot = fakeMarsBot({
    game,
    player: botPlayer,
    humanPlayer: human,
    megacredits: 0,
    neuralInstanceSpace: undefined,
    awardValue: (award) => awardValues[award.name] ?? 0,
    ...fields,
  });
  return {game, human, botPlayer, marsBot};
}

/** Finds an empty land space whose six neighbours are all empty land. */
function inlandSpace(marsBot: IMarsBot): Space {
  return marsBot.game.board.getAvailableSpacesOnLand(marsBot.player).find((space) => {
    const adjacent = marsBot.game.board.getAdjacentSpaces(space);
    return adjacent.length === 6 && adjacent.every((s) => s.spaceType === SpaceType.LAND && s.tile === undefined);
  })!;
}

/** Returns the VP on the line named `name`, or undefined when there is no such line. */
function lineVP(marsBot: IMarsBot, name: string): number | undefined {
  return new MarsBotScoring(marsBot).calculate().detailsCards.find((line) => line.cardName === name)?.victoryPoint;
}

describe('MarsBotScoring', () => {
  it("counts MarsBot's terraform rating", () => {
    const {botPlayer, marsBot} = setup();
    botPlayer.terraformRating = 25;

    expect(new MarsBotScoring(marsBot).calculate().terraformRating).eq(25);
  });

  it('scores 5 VP for each milestone MarsBot claimed', () => {
    const {game, human, botPlayer, marsBot} = setup();
    game.claimedMilestones.push(
      {player: botPlayer, milestone: new Terraformer()},
      {player: human, milestone: new Mayor()},
    );

    const vp = new MarsBotScoring(marsBot).calculate();

    const expectedDetails = [{message: 'Claimed ${0} milestone', messageArgs: ['Terraformer'], victoryPoint: 5}];
    expect(vp.milestones).eq(5);
    expect(vp.detailsMilestones).deep.eq(expectedDetails);
  });

  for (const run of [
    {awardValue: 2, expected: 0},
    {awardValue: 3, expected: 5},
    {awardValue: 4, expected: 5},
  ]) {
    it('scores 5 VP for each funded award MarsBot ties or leads: ' + JSON.stringify(run), () => {
      const {game, human, marsBot} = setup({}, {Thermalist: run.awardValue});
      human.heat = 3;
      game.fundedAwards.push({player: human, award: new Thermalist()});

      expect(new MarsBotScoring(marsBot).calculate().awards).eq(run.expected);
    });
  }

  it('lists the awards MarsBot scores', () => {
    const {game, human, marsBot} = setup({}, {Banker: 1});
    game.fundedAwards.push({player: human, award: new Banker()});

    const vp = new MarsBotScoring(marsBot).calculate();

    const expectedDetails = [{
      message: '${0} place for ${1} award (funded by ${2})',
      messageArgs: ['1st', 'Banker', human.name],
      victoryPoint: 5,
    }];
    expect(vp.detailsAwards).deep.eq(expectedDetails);
  });

  it("scores MarsBot's greeneries, and the greeneries next to its cities", () => {
    const {game, human, botPlayer, marsBot} = setup();
    const city = inlandSpace(marsBot);
    game.simpleAddTile(botPlayer, city, {tileType: TileType.CITY});
    const [first, second] = game.board.getAdjacentSpaces(city);
    game.simpleAddTile(botPlayer, first, {tileType: TileType.GREENERY});
    game.simpleAddTile(human, second, {tileType: TileType.GREENERY});

    const vp = new MarsBotScoring(marsBot).calculate();

    expect(vp.greenery).eq(1);
    expect(vp.city).eq(2);
  });

  it("scores 1 VP for each space next to the Neural Instance that the player doesn't hold", () => {
    const {game, human, botPlayer, marsBot: withoutTile} = setup();
    const space = inlandSpace(withoutTile);
    const marsBot = fakeMarsBot({...withoutTile, neuralInstanceSpace: space});
    const [first, second] = game.board.getAdjacentSpaces(space);
    game.simpleAddTile(human, first, {tileType: TileType.GREENERY});
    game.simpleAddTile(botPlayer, second, {tileType: TileType.GREENERY});

    expect(lineVP(marsBot, 'Neural Instance')).eq(5);
  });

  it('scores no Neural Instance VP before MarsBot places it', () => {
    const {marsBot} = setup();

    expect(lineVP(marsBot, 'Neural Instance')).is.undefined;
  });

  for (const run of [
    {generation: 1, expected: 2},
    {generation: 19, expected: 17},
    {generation: 20, expected: undefined},
  ]) {
    it("turns MarsBot's M€ into VP at the generation's rate: " + JSON.stringify(run), () => {
      const {game, marsBot} = setup({megacredits: 17});
      game.generation = run.generation;

      expect(lineVP(marsBot, 'MC to VP')).eq(run.expected);
    });
  }

  for (const run of [
    {generation: 12, prelude: false, expected: 8},
    {generation: 13, prelude: false, expected: 7},
    {generation: 19, prelude: false, expected: 1},
    {generation: 20, prelude: false, expected: undefined},
    {generation: 10, prelude: true, expected: 8},
    {generation: 11, prelude: true, expected: 7},
    {generation: 17, prelude: true, expected: 1},
    {generation: 18, prelude: true, expected: undefined},
  ]) {
    it('reads the M€ per VP table: ' + JSON.stringify(run), () => {
      const [game] = testGame(2, {expansions: {prelude: run.prelude}});
      game.generation = run.generation;

      expect(MarsBotScoring.currentMcPerVP(game)).eq(run.expected);
    });
  }

  for (const run of [
    {verminInEffect: false, expected: undefined},
    {verminInEffect: true, expected: -1},
  ]) {
    it("takes 1 VP for each of MarsBot's cities with Vermin in effect: " + JSON.stringify(run), () => {
      const {game, botPlayer, marsBot} = setup();
      game.simpleAddTile(botPlayer, inlandSpace(marsBot), {tileType: TileType.CITY});
      game.verminInEffect = run.verminInEffect;

      expect(lineVP(marsBot, CardName.VERMIN)).eq(run.expected);
    });
  }

  it('scores 1 VP for the chairman and each party leader MarsBot holds', () => {
    const {game, botPlayer, marsBot} = setup();
    const turmoil = Turmoil.getTurmoil(game);
    turmoil.chairman = botPlayer;
    turmoil.parties[0].partyLeader = botPlayer;
    turmoil.parties[1].partyLeader = botPlayer;

    expect(lineVP(marsBot, 'Turmoil Points')).eq(3);
  });

  it('scores no Turmoil VP without Turmoil', () => {
    const [game, human, botPlayer] = testGame(2);
    const marsBot = fakeMarsBot({
      game, player: botPlayer, humanPlayer: human, megacredits: 0, neuralInstanceSpace: undefined,
    });

    expect(lineVP(marsBot, 'Turmoil Points')).is.undefined;
  });

  it('adds up every part, with the corp VP', () => {
    const {game, human, botPlayer, marsBot} = setup({megacredits: 16, corpVictoryPoints: () => 4});
    game.claimedMilestones.push({player: botPlayer, milestone: new Terraformer()});
    Turmoil.getTurmoil(game).chairman = botPlayer;
    game.fundedAwards.push({player: human, award: new Banker()});

    const vp = new MarsBotScoring(marsBot).calculate();

    expect(vp.victoryPoints).eq(2 + 1 + 4);
    expect(vp.total).eq(20 + 5 + 5 + 2 + 1 + 4);
  });
});
