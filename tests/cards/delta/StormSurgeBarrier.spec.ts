import {expect} from 'chai';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {StormSurgeBarrier} from '@/server/cards/delta/StormSurgeBarrier';
import {OrOptions} from '@/server/inputs/OrOptions';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';

describe('StormSurgeBarrier', () => {
  it('requires the player to own a city adjacent to an ocean', () => {
    const [game, player, opponent] = testGame(2, {expansions: {deltaProject: true}});
    const card = new StormSurgeBarrier();
    const ocean = game.board.getAvailableSpacesForOcean(player)[0];
    const city = game.board.getAdjacentSpaces(ocean)[0];
    city.tile = {tileType: TileType.CITY};
    city.player = player;
    expect(card.canPlay(player)).is.false;

    ocean.tile = {tileType: TileType.OCEAN};
    city.player = opponent;
    expect(card.canPlay(player)).is.false;

    city.player = player;
    expect(card.canPlay(player)).is.true;
  });

  it('gains energy once per owned coastal tile and ignores land claims and opposing tiles', () => {
    const [game, player, opponent] = testGame(2, {expansions: {deltaProject: true}});
    const card = new StormSurgeBarrier();
    const ocean = game.board.spaces.find((space) => game.board.getAdjacentSpaces(space).length === 6)!;
    const [city, secondOcean, otherTile, opposingTile, claim] = game.board.getAdjacentSpaces(ocean);
    ocean.tile = {tileType: TileType.OCEAN};
    secondOcean.tile = {tileType: TileType.OCEAN};
    city.tile = {tileType: TileType.CITY};
    city.player = player;
    otherTile.tile = {tileType: TileType.GREENERY};
    otherTile.player = player;
    opposingTile.tile = {tileType: TileType.GREENERY};
    opposingTile.player = opponent;
    claim.player = player;
    expect(game.board.getAdjacentSpaces(city)).includes(secondOcean);

    expect(card.action(player)).is.undefined;
    expect(player.energy).eq(2);
  });

  it('can take the action for zero energy when neither branch changes the board', () => {
    const [/* game */, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new StormSurgeBarrier();
    player.playedCards.push(card);

    expect(card.canAct()).is.true;
    expect(card.action(player)).is.undefined;
    expect(player.energy).eq(0);
    expect(player.deltaProjectData!.position).eq(0);
  });

  it('offers both actions when it can advance and resolves the one-step reward', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new StormSurgeBarrier();
    player.playedCards.push(card);
    player.energy = 2;
    player.defer(card.action(player));
    runAllActions(game);

    const input = cast(player.getWaitingFor(), OrOptions);
    expect(input.options.map((option) => option.buttonLabel)).deep.eq(['Gain energy', 'Advance']);
    player.process({type: 'or', index: 1, response: {type: 'option'}});
    expect(player.energy).eq(1);
    expect(player.deltaProjectData!.position).eq(1);
    expect(cast(player.getWaitingFor(), OrOptions).options.map((option) => option.buttonLabel)).deep.eq(['Gain steel', 'Gain plants']);
  });
});
