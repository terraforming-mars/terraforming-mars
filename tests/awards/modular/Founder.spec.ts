import {expect} from 'chai';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {testGame} from '../../TestGame';
import {addGreenery, addCity, runAllActions} from '../../TestingUtils';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {NaturalPreserve} from '../../../src/server/cards/base/NaturalPreserve';
import {EmptyBoard} from '../../testing/EmptyBoard';
import {Founder} from '../../../src/server/awards/modular/Founder';
import {cast} from '../../../src/common/utils/utils';
import {TileType} from '@/common/TileType';
import {SpaceType} from '@/common/boards/SpaceType';

describe('Founder', () => {
  let founder: Founder;
  let player: TestPlayer;
  let player2: TestPlayer;
  let player3: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    [game, player, player2, player3] = testGame(3);
    game.board = EmptyBoard.newInstance();
    founder = new Founder();
  });

  function scores(): Array<number> {
    return [
      founder.getScore(player),
      founder.getScore(player2),
      founder.getScore(player3)];
  }

  it('Takes action, Founder Milestone does not get a benefit', () => {
    const naturalPreserve = new NaturalPreserve();
    naturalPreserve.play(player2);
    runAllActions(game);
    const action = cast(player2.popWaitingFor(), SelectSpace);
    const naturalPreserveSpace = action.spaces[0];
    action.cb(naturalPreserveSpace);

    expect(scores()).deep.eq([0, 0, 0]);

    const adjacentSpaces = game.board.getAdjacentSpaces(naturalPreserveSpace);

    addGreenery(player2, adjacentSpaces[0].id);

    expect(scores()).deep.eq([0, 1, 0]);

    addCity(player3, adjacentSpaces[1].id);

    expect(scores()).deep.eq([0, 1, 1]);
  });

  it('Counts the Neural Instance tile as special only for MarsBot', () => {
    const [game, human] = testGame(1, {automa: {enabled: true}});
    game.board = EmptyBoard.newInstance();
    const marsBotPlayer = game.marsBotPlayer!;
    const neuralInstance = game.board.getAvailableSpacesOnLand(human)[0];
    game.simpleAddTile(marsBotPlayer, neuralInstance, {tileType: TileType.NEURAL_INSTANCE});
    const adjacentSpaces = game.board.getAdjacentSpaces(neuralInstance);
    addGreenery(human, adjacentSpaces[0].id);
    addGreenery(marsBotPlayer, adjacentSpaces[1].id);

    expect(founder.getScore(human)).eq(0);
    expect(founder.getScore(marsBotPlayer)).eq(1);
  });

  it('Counts tiles on the Moon', () => {
    const [game, player] = testGame(1, {expansions: {moon: true}});
    const moon = game.moonData!.moon;
    const tradeStation = moon.getAvailableSpacesOnLand(player)[0];
    game.simpleAddTile(player, tradeStation, {tileType: TileType.LUNA_TRADE_STATION});
    const adjacentSpace = moon.getAdjacentSpaces(tradeStation).filter((space) => space.spaceType === SpaceType.LAND)[0];

    expect(founder.getScore(player)).eq(0);

    game.simpleAddTile(player, adjacentSpace, {tileType: TileType.MOON_MINE});

    expect(founder.getScore(player)).eq(1);
  });
});
