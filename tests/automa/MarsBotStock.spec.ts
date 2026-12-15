import {expect} from 'chai';
import {Resource} from '@/common/Resource';
import {Units} from '@/common/Units';
import {SeededRandom} from '@/common/utils/Random';
import {IGame} from '@/server/IGame';
import {MarsBot} from '@/server/automa/MarsBot';
import {MarsBotStock} from '@/server/automa/MarsBotStock';
import {THARSIS_MARSBOT_BOARD} from '@/server/automa/boards/TharsisMarsBot';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';

describe('MarsBotStock', () => {
  let game: IGame;
  let player: TestPlayer;
  let marsBot: MarsBot;
  let stock: MarsBotStock;

  beforeEach(() => {
    [game, player] = testGame(1, {automa: true});
    marsBot = new MarsBot(game, THARSIS_MARSBOT_BOARD, new SeededRandom(0));
    marsBot.megacredits = 10;
    stock = new MarsBotStock(marsBot);
  });

  for (const run of [
    {resource: Resource.PLANTS, amount: -3, expected: 7},
    {resource: Resource.STEEL, amount: -12, expected: 0},
    {resource: Resource.MEGACREDITS, amount: -4, expected: 6},
    {resource: Resource.PLANTS, amount: 3, expected: 10},
  ]) {
    it(`loses M€ for any resource and gains nothing, ${JSON.stringify(run)}`, () => {
      stock.add(run.resource, run.amount, {from: {player}});

      expect(marsBot.megacredits).eq(run.expected);
      expect(stock[run.resource]).eq(run.expected);
    });
  }

  for (const run of [
    {megacredits: 10, expected: {stolen: 4, left: 6}},
    {megacredits: 3, expected: {stolen: 3, left: 0}},
    {megacredits: 0, expected: {stolen: 0, left: 0}},
  ]) {
    it(`gives a thief the resource it steals, ${JSON.stringify(run)}`, () => {
      marsBot.megacredits = run.megacredits;

      stock.steal(Resource.STEEL, 4, player);

      expect(player.stock.asUnits()).deep.eq(Units.of({steel: run.expected.stolen}));
      expect(marsBot.megacredits).eq(run.expected.left);
    });
  }

  it('counts as a loss of plants for Crash Site Cleanup', () => {
    stock.add(Resource.STEEL, -1, {from: {player}});
    expect(game.someoneHasRemovedOtherPlayersPlants).is.false;

    stock.add(Resource.PLANTS, -1, {from: {player}});
    expect(game.someoneHasRemovedOtherPlayersPlants).is.true;
  });

  it('pays for several resources out of the one supply', () => {
    expect(stock.has(Units.of({steel: 4, plants: 6}))).is.true;
    expect(stock.has(Units.of({steel: 5, plants: 6}))).is.false;
    expect(stock.canAdjust(Units.of({steel: -4, plants: -6, heat: 3}))).is.true;
    expect(stock.canAdjust(Units.of({steel: -5, plants: -6, heat: 3}))).is.false;
  });
});
