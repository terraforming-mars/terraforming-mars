import {expect} from 'chai';
import {SpaceBonus} from '../../src/common/boards/SpaceBonus';
import {IGame} from '../../src/server/IGame';
import {DEFAULT_GAME_OPTIONS} from '../../src/server/game/GameOptions';
import {AresTestHelper} from './AresTestHelper';
import {EmptyBoard} from '../testing/EmptyBoard';
import {TileType} from '../../src/common/TileType';
import {SpaceType} from '../../src/common/boards/SpaceType';
import {Resource} from '../../src/common/Resource';
import {SelectProductionToLose} from '../../src/server/inputs/SelectProductionToLose';
import {PlaceOceanTile} from '../../src/server/deferredActions/PlaceOceanTile';
import {Athena} from '../../src/server/cards/community/Athena';
import {TharsisBoard} from '../../src/server/boards/TharsisBoard';
import {DesperateMeasures} from '../../src/server/cards/ares/DesperateMeasures';
import {Phase} from '../../src/common/Phase';
import {TestPlayer} from '../TestPlayer';
import {AresHazards} from '../../src/server/ares/AresHazards';
import {SeededRandom} from '../../src/common/utils/Random';
import {Units} from '../../src/common/Units';
import {addOcean, runAllActions, setRulingParty} from '../TestingUtils';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {testGame} from '../TestGame';
import {PartyName} from '../../src/common/turmoil/PartyName';
import {cast} from '../../src/common/utils/utils';

// oddly, this no longer tests AresHandler calls. So that's interesting.
// TODO(kberg): break up tests, but no rush.
describe('AresHandler', () => {
  let player: TestPlayer;
  let otherPlayer: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    [game, player, otherPlayer] = testGame(2, {expansions: {ares: true}});
    game.board = EmptyBoard.newInstance();
  });

  it('Get adjacency bonus', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [SpaceBonus.DRAW_CARD]};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.RESTRICTED_AREA});

    player.megaCredits = 0;
    player.cardsInHand = [];
    otherPlayer.megaCredits = 0;
    otherPlayer.cardsInHand = [];

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});

    // player who placed next to Restricted area gets a card, but no money.
    expect(player.megaCredits).is.eq(0);
    expect(player.cardsInHand).is.length(1);

    // player who owns Restricted area gets money, but no card.
    expect(otherPlayer.megaCredits).is.eq(1);
    expect(otherPlayer.cardsInHand).is.length(0);
  });

  it('Get multiple bonuses', () => {
    const greenerySpace = game.board.getAvailableSpacesForGreenery(player)[0];
    const adjacentSpaces = game.board.getAdjacentSpaces(greenerySpace);
    const [firstSpace, secondSpace] = adjacentSpaces;
    firstSpace.adjacency = {bonus: [SpaceBonus.STEEL]};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.MINING_RIGHTS});


    secondSpace.adjacency = {bonus: [SpaceBonus.TITANIUM]};
    game.addTile(otherPlayer, secondSpace, {tileType: TileType.MINING_AREA});

    player.stock.override(Units.EMPTY);
    otherPlayer.stock.override(Units.EMPTY);

    game.addTile(player, greenerySpace, {tileType: TileType.GREENERY});

    expect(player.stock.asUnits()).deep.eq(Units.of({titanium: 1, steel: 1}));
    expect(otherPlayer.stock.asUnits()).deep.eq(Units.of({megacredits: 2}));
  });

  it('Pay Adjacency Costs', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [], cost: 2};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.NUCLEAR_ZONE});

    player.megaCredits = 2;
    otherPlayer.megaCredits = 0;

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    game.deferredActions.peek()!.execute();

    // player who placed next to Nuclear zone, loses two money.
    expect(player.megaCredits).is.eq(0);

    // player who owns Nuclear zone doesn't get an adjacency bonus.
    expect(otherPlayer.megaCredits).is.eq(0);
  });

  it('Cannot afford adjacency costs', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [], cost: 2};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.NUCLEAR_ZONE});

    otherPlayer.megaCredits = 0;

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];

    expect(() => {
      game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    }).to.throw(/Placing here costs 2 M€/);
  });

  it('Pay adjacent hazard costs - mild', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_MILD);

    // No resources available to play the tile.
    player.production.add(Resource.MEGACREDITS, -5);

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    expect(() => {
      game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    }).to.throw(/Placing here costs 1 units of production/);

    player.production.add(Resource.PLANTS, 7);
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    runAllActions(game);
    const input = cast(player.getWaitingFor(), SelectProductionToLose);
    expect(input.unitsToLose).eq(1);
    expect(input.warning).is.undefined;
    input.cb(Units.of({plants: 1}));
    expect(player.production.plants).eq(6);
  });

  it('pay adjacent hazard costs - severe', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_SEVERE);

    // No resources available to play the tile.
    player.production.add(Resource.MEGACREDITS, -5);

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    try {
      game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    } catch (err) {
      expect(String(err)).includes('Placing here costs 2 units of production');
    }

    player.production.add(Resource.PLANTS, 7);
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});

    runAllActions(game);
    const input = cast(player.getWaitingFor(), SelectProductionToLose);
    expect(input.unitsToLose).eq(2);
    expect(input.pairs).eq(1);
    expect(input.warning).eq('Placing next to severe hazards requires losing 2 units of the same production.');
    input.process({type: 'productionToLose', units: Units.of({plants: 2})}, player);
    expect(player.production.plants).eq(5);
  });

  it('pay adjacent hazard costs - severe must come from a single production', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_SEVERE);

    player.production.add(Resource.MEGACREDITS, -5);
    player.production.add(Resource.STEEL, 1);
    player.production.add(Resource.TITANIUM, 1);

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    expect(() => {
      game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    }).to.throw(/Placing here costs 2 units of production/);

    player.production.add(Resource.STEEL, 1);
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});
    runAllActions(game);
    const input = cast(player.getWaitingFor(), SelectProductionToLose);
    expect(() => input.process({type: 'productionToLose', units: Units.of({steel: 1, titanium: 1})}, player))
      .to.throw(/must be 2 steps from a single production/);
    input.process({type: 'productionToLose', units: Units.of({steel: 2})}, player);
    expect(player.production.steel).eq(0);
    expect(player.production.titanium).eq(1);
  });

  it('available spaces - severe hazard must be payable from a single production', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_SEVERE);
    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace).find((s) => s.spaceType === SpaceType.LAND)!;

    player.production.add(Resource.MEGACREDITS, -5);
    player.production.add(Resource.PLANTS, 1);
    player.production.add(Resource.HEAT, 1);
    player.production.add(Resource.ENERGY, 1);
    expect(game.board.getAvailableSpacesOnLand(player)).does.not.include(adjacentSpace);

    player.production.add(Resource.HEAT, 1);
    expect(game.board.getAvailableSpacesOnLand(player)).includes(adjacentSpace);
  });

  it('available spaces - oceans on land ignore hazard production costs', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_SEVERE);
    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace).find((s) => s.spaceType === SpaceType.LAND)!;

    player.production.add(Resource.MEGACREDITS, -5);
    expect(game.board.getAvailableSpacesOnLand(player)).does.not.include(adjacentSpace);

    const selectSpace = cast(new PlaceOceanTile(player, {on: 'land'}).execute(), SelectSpace);
    expect(selectSpace.spaces).includes(adjacentSpace);
  });

  it('available spaces - Athena ignores hazard production costs', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_SEVERE);
    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace).find((s) => s.spaceType === SpaceType.LAND)!;

    player.production.add(Resource.MEGACREDITS, -5);
    expect(game.board.getAvailableSpacesOnLand(player)).does.not.include(adjacentSpace);

    player.playedCards.push(new Athena());
    expect(game.board.getAvailableSpacesOnLand(player)).includes(adjacentSpace);
  });

  it('available spaces - exactly enough production', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_MILD);
    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace).find((s) => s.spaceType === SpaceType.LAND)!;

    player.production.add(Resource.MEGACREDITS, -5);
    expect(game.board.getAvailableSpacesOnLand(player)).does.not.include(adjacentSpace);

    player.production.add(Resource.PLANTS, 1);
    expect(game.board.getAvailableSpacesOnLand(player)).includes(adjacentSpace);
  });

  it('pay adjacent hazard costs - severe and mild', () => {
    const spaces = game.board.getAvailableSpacesOnLand(player);
    const target = spaces.find((space) => game.board.getAdjacentSpaces(space).filter((s) => s.spaceType === SpaceType.LAND).length >= 2)!;
    const [severeSpace, mildSpace] = game.board.getAdjacentSpaces(target).filter((s) => s.spaceType === SpaceType.LAND);
    AresHazards.putHazardAt(game, severeSpace, TileType.DUST_STORM_SEVERE);
    AresHazards.putHazardAt(game, mildSpace, TileType.EROSION_MILD);

    player.production.add(Resource.MEGACREDITS, -5);
    player.production.add(Resource.PLANTS, 2);
    player.production.add(Resource.HEAT, 1);

    game.addTile(player, target, {tileType: TileType.GREENERY});
    runAllActions(game);

    const input = cast(player.popWaitingFor(), SelectProductionToLose);
    expect(input.unitsToLose).eq(3);
    expect(input.pairs).eq(1);
    input.process({type: 'productionToLose', units: Units.of({plants: 2, heat: 1})}, player);
    expect(player.production.plants).eq(0);
    expect(player.production.heat).eq(0);
    runAllActions(game);
    expect(player.popWaitingFor()).is.undefined;
  });

  it('Adjacent hazard costs do not apply to oceans', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_MILD);

    const before = player.production.asUnits();

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.OCEAN});
    expect(game.deferredActions.peek()).is.undefined;

    const after = player.production.asUnits();
    expect(before).to.deep.eq(after);
  });

  it('cover mild hazard', () => {
    const space = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, space, TileType.EROSION_MILD);
    player.megaCredits = 8;
    expect(player.terraformRating).eq(20);

    game.addTile(player, space, {tileType: TileType.GREENERY});
    game.deferredActions.peek()!.execute();

    expect(space.tile!.tileType).eq(TileType.GREENERY);
    expect(player.megaCredits).is.eq(0);
    expect(player.terraformRating).eq(21);
  });

  it('cover severe hazard', () => {
    const space = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, space, TileType.EROSION_SEVERE);
    player.megaCredits = 16;
    expect(player.terraformRating).eq(20);

    game.addTile(player, space, {tileType: TileType.GREENERY});
    game.deferredActions.peek()!.execute();

    expect(space.tile!.tileType).eq(TileType.GREENERY);
    expect(player.megaCredits).is.eq(0);
    expect(player.terraformRating).eq(22);
  });

  // Issue #7855: covering a hazard with Reds in power requires paying both the hazard
  // cost and the Reds TR cost, but assertCanPay only checks the hazard cost.
  it('cover mild hazard with Reds in power requires enough for hazard and TR cost', () => {
    [game, player] = testGame(2, {expansions: {ares: true, turmoil: true}});
    game.board = EmptyBoard.newInstance();
    setRulingParty(game, PartyName.REDS, 'rp01');

    const space = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, space, TileType.EROSION_MILD);

    // Covering mild erosion costs 8 MC (hazard) + 3 MC (Reds TR increase) = 11 MC total.
    // With only 10 MC, the placement should be rejected.
    player.megaCredits = 10;
    expect(() => game.addTile(player, space, {tileType: TileType.GREENERY})).to.throw('Placing here costs 8 M€, additional M€ for 1 TR');
  });

  it('hazard space is not available when Reds in power and player cannot afford hazard and TR cost', () => {
    [game, player] = testGame(2, {expansions: {ares: true, turmoil: true}});
    game.board = EmptyBoard.newInstance();
    setRulingParty(game, PartyName.REDS, 'rp01');

    const space = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, space, TileType.EROSION_MILD);

    player.megaCredits = 10;
    expect(game.board.getAvailableSpacesOnLand(player)).to.not.include(space);

    player.megaCredits = 11;
    expect(game.board.getAvailableSpacesOnLand(player)).to.include(space);
  });

  it('Placing on top of an ocean does not regrant bonuses', () => {
    game.board = TharsisBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));
    const space = game.board.getSpaces(SpaceType.OCEAN).find((space) => {
      return space.bonus.length > 0 && space.bonus[0] === SpaceBonus.PLANT;
    })!;
    expect(otherPlayer.plants).eq(0);
    expect(player.plants).eq(0);

    game.addOcean(otherPlayer, space);
    // Placing an Ocean City on top of the ocean will not grant player plants.
    game.addTile(player, space, {tileType: TileType.OCEAN_CITY});

    expect(otherPlayer.plants).greaterThan(0);
    expect(player.plants).eq(0);
  });

  it('No adjacency bonuses during WGT', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [SpaceBonus.DRAW_CARD]};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.RESTRICTED_AREA});
    game.phase = Phase.SOLAR;

    player.megaCredits = 0;
    player.cardsInHand = [];
    otherPlayer.megaCredits = 0;
    otherPlayer.cardsInHand = [];

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});

    // Neither player gets money or a card.
    expect(player.megaCredits).is.eq(0);
    expect(player.cardsInHand).is.length(0);
    expect(otherPlayer.megaCredits).is.eq(0);
    expect(otherPlayer.cardsInHand).is.length(0);
  });

  it('No adjacency costs during WGT', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [], cost: 2};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.NUCLEAR_ZONE});
    game.phase = Phase.SOLAR;

    player.megaCredits = 2;
    otherPlayer.megaCredits = 0;

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});

    // player who placed next to Nuclear zone, loses nothing.
    expect(player.megaCredits).is.eq(2);
  });

  it('No adjacency hazard costs during WGT', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, firstSpace, TileType.DUST_STORM_MILD);
    game.phase = Phase.SOLAR;

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.GREENERY});

    // Not asking you which production to lose.
    expect(game.deferredActions).has.lengthOf(0);
  });

  it('No hazard coverage cost or bonus during WGT', () => {
    const space = game.board.getAvailableSpacesOnLand(player)[0];
    AresHazards.putHazardAt(game, space, TileType.EROSION_SEVERE);
    player.megaCredits = 8;
    expect(player.terraformRating).eq(20);
    game.phase = Phase.SOLAR;

    game.addTile(player, space, {tileType: TileType.GREENERY});

    expect(space.tile!.tileType).eq(TileType.GREENERY);

    // No costs or benefits
    expect(player.megaCredits).is.eq(8);
    expect(player.terraformRating).eq(20);
  });

  it('Placing an ocean does not pay adjacency costs', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [], cost: 2};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.NUCLEAR_ZONE});
    player.megaCredits = 0;

    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.addTile(player, adjacentSpace, {tileType: TileType.OCEAN});

    expect(game.deferredActions.peek()).is.undefined;
    expect(adjacentSpace.tile?.tileType).eq(TileType.OCEAN);
  });

  it('Upgrading an ocean pays adjacency costs', () => {
    const firstSpace = game.board.getAvailableSpacesOnLand(player)[0];
    firstSpace.adjacency = {bonus: [], cost: 2};
    game.addTile(otherPlayer, firstSpace, {tileType: TileType.NUCLEAR_ZONE});
    const adjacentSpace = game.board.getAdjacentSpaces(firstSpace)[0];
    game.simpleAddTile(player, adjacentSpace, {tileType: TileType.OCEAN});
    player.megaCredits = 0;

    expect(() => {
      game.addTile(player, adjacentSpace, {tileType: TileType.OCEAN_CITY});
    }).to.throw(/Placing here costs 2 M€/);
  });

  it('Ocean space next to Nuclear Zone is available for a plain ocean', () => {
    const [game, player] = testGame(2, {expansions: {ares: true}});
    const oceanSpace = game.board.getAvailableSpacesForOcean(player)[0];
    const nuclearZoneSpace = game.board.getAdjacentSpaces(oceanSpace).find((s) => s.spaceType === SpaceType.LAND && s.tile === undefined)!;
    nuclearZoneSpace.adjacency = {bonus: [], cost: 2};
    game.simpleAddTile(player, nuclearZoneSpace, {tileType: TileType.NUCLEAR_ZONE});
    player.megaCredits = 0;

    const selectSpace = cast(new PlaceOceanTile(player).execute(), SelectSpace);

    expect(selectSpace.spaces).includes(oceanSpace);
  });
});

describe('Hazard tests', () => {
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    [game, player/* , player2 */] = testGame(2, {expansions: {ares: true}, aresHazards: true});
  });

  it('erosion appears after the third ocean', () => {
    addOcean(player);
    addOcean(player);

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.EROSION_MILD)).is.undefined;

    addOcean(player);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.EROSION_MILD)).has.lengthOf(2);
  });

  it('dust storms disappear after the sixth ocean', () => {
    addOcean(player);
    addOcean(player);
    addOcean(player);
    addOcean(player);
    addOcean(player);

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).has.lengthOf(3);
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).is.undefined;
    const prior = player.terraformRating;

    addOcean(player);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).is.undefined;
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).is.undefined;
    expect(player.terraformRating).eq(prior + 2); // One for the ocean, once for the dust storm event.
  });

  it('dust storms disappear after the sixth ocean, desperate measures changes that', () => {
    addOcean(player);
    addOcean(player);
    addOcean(player);
    addOcean(player);
    addOcean(player);

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).has.lengthOf(3);
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).is.undefined;

    // The key two lines
    const protectedDustStorm = tiles.get(TileType.DUST_STORM_MILD)![0];
    cast(new DesperateMeasures().play(player), SelectSpace).cb(protectedDustStorm);

    const priorTr = player.terraformRating;

    addOcean(player);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).has.lengthOf(1);
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).is.undefined;
    expect(player.terraformRating).eq(priorTr + 2); // One for the ocean, once for the dust storm event.
  });

  it('dust storms amplify at 5% oxygen', () => {
    while (game.getOxygenLevel() < 4) {
      game.increaseOxygenLevel(player, 1);
    }

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).has.lengthOf(3);
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).is.undefined;

    game.increaseOxygenLevel(player, 1);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).is.undefined;
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).has.lengthOf(3);
  });

  it('amplifying dust storms does not change desperate measures', () => {
    while (game.getOxygenLevel() < 4) {
      game.increaseOxygenLevel(player, 1);
    }

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).has.lengthOf(3);
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).is.undefined;
    const protectedTile = tiles.get(TileType.DUST_STORM_MILD)![0];
    protectedTile.tile!.protectedHazard = true;

    game.increaseOxygenLevel(player, 1);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.DUST_STORM_MILD)).is.undefined;
    expect(tiles.get(TileType.DUST_STORM_SEVERE)).has.lengthOf(3);
    expect(protectedTile.tile!.protectedHazard).is.true;
  });

  it('erosions amplify at -4C', () => {
    while (game.getTemperature() < -6) {
      game.increaseTemperature(player, 1);
    }
    addOcean(player);
    addOcean(player);
    addOcean(player);

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.EROSION_MILD)).has.lengthOf(2);
    expect(tiles.get(TileType.EROSION_SEVERE)).is.undefined;

    game.increaseTemperature(player, 1);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.EROSION_MILD)).is.undefined;
    expect(tiles.get(TileType.EROSION_SEVERE)).has.lengthOf(2);
  });

  it('severe erosions appear at third ocean when temperature passes -4C', () => {
    while (game.getTemperature() < -6) {
      game.increaseTemperature(player, 1);
    }
    addOcean(player);
    addOcean(player);

    let tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.EROSION_MILD)).is.undefined;
    expect(tiles.get(TileType.EROSION_SEVERE)).is.undefined;

    game.increaseTemperature(player, 1);

    expect(tiles.get(TileType.EROSION_MILD)).is.undefined;
    expect(tiles.get(TileType.EROSION_SEVERE)).is.undefined;

    addOcean(player);

    tiles = AresTestHelper.byTileType(AresTestHelper.getHazards(player));
    expect(tiles.get(TileType.EROSION_MILD)).is.undefined;
    expect(tiles.get(TileType.EROSION_SEVERE)).has.lengthOf(2);
  });

  it('Placing a hazard tile removes underground components', () => {
    const [game, player] = testGame(2, {expansions: {ares: true, underworld: true}});
    const [space1, space2] = game.board.getAvailableSpacesOnLand(player);

    space1.undergroundResources = 'card1';
    space2.excavator = player;

    AresHazards.putHazardAt(game, space1, TileType.EROSION_MILD);

    expect(space1.excavator).is.undefined;
    expect(space1.undergroundResources).is.undefined;

    AresHazards.putHazardAt(game, space2, TileType.EROSION_MILD);

    expect(space2.excavator).is.undefined;
    expect(space2.undergroundResources).is.undefined;
  });
});

