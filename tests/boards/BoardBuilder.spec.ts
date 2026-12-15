import {expect} from 'chai';
import {TharsisBoard} from '../../src/server/boards/TharsisBoard';
import {SpaceType} from '../../src/common/boards/SpaceType';
import {SeededRandom} from '../../src/common/utils/Random';
import {DEFAULT_GAME_OPTIONS} from '../../src/server/game/GameOptions';
import {MultiSet} from 'mnemonist';
import {SpaceName} from '../../src/common/boards/SpaceName';
import {ArabiaTerraBoard} from '../../src/server/boards/ArabiaTerraBoard';
import {BoardBuilder, preservingShuffle} from '../../src/server/boards/BoardBuilder';
import {AmazonisPlanitiaFanBoard} from '../../src/server/boards/AmazonisPlanitiaFanBoard';
import {CardName} from '../../src/common/cards/CardName';

describe('BoardBuilder', () => {
  const preservingRuns = [
    {array: [0, 1, 2, 3, 4], preservedIndexes: [1], expected: [1]},
    {array: [0, 1, 2, 3, 4], preservedIndexes: [1, 2, 3], expected: [1, 2, 3]},
    {array: ['a', 'b', 'c', 'd', 'e'], preservedIndexes: [2, 4], expected: ['c', 'e']},
  ] as const;
  for (const run of preservingRuns) {
    it('Preserving shuffle preserves ' + JSON.stringify(run), () => {
      for (let idx = 0; idx < 500; idx++) {
        const seed = Math.random();
        const array = [...run.array];
        preservingShuffle(array, run.preservedIndexes, new SeededRandom(seed));
        expect(array, `for seed ${seed}`).to.have.members(run.array);
        expect(array.filter((_, idx) => (run.preservedIndexes as unknown as Array<number>).includes(idx)), `for seed ${seed}`).deep.eq(run.expected);
      }
    });
  }

  it('Randomized maps have space types on all spaces, #4056', () => {
    const spaces = new MultiSet<string>();
    const seeds = [];
    for (let idx = 0; idx < 500; idx++) {
      const seed = Math.random();
      const board = TharsisBoard.newInstance({
        ...DEFAULT_GAME_OPTIONS,
        shuffleMapOption: true,
      },
      new SeededRandom(seed));
      for (const space of board.spaces) {
        if (space.spaceType === undefined) {
          seeds.push(seed);
          console.log(`Bad seed ${seed}`);
          spaces.add(space.id);
        }
      }
    }
    expect(spaces.size, spaces.toJSON() + ' ' + JSON.stringify(seeds)).eq(0);
  });

  it('Randomized maps preserve land spaces', () => {
    for (let idx = 0; idx < 500; idx++) {
      const seed = Math.random();
      const board = TharsisBoard.newInstance({
        ...DEFAULT_GAME_OPTIONS,
        shuffleMapOption: true,
      },
      new SeededRandom(seed));
      const reservedSpaces = [SpaceName.NOCTIS_CITY, ...board.volcanicSpaceIds].map((id) => board.getSpaceOrThrow(id).spaceType);
      expect(reservedSpaces, `for seed ${seed}`).deep.eq([SpaceType.LAND, SpaceType.LAND, SpaceType.LAND, SpaceType.LAND, SpaceType.LAND]);
    }
  });

  it('Randomized maps preserve cove spaces', () => {
    for (let idx = 0; idx < 500; idx++) {
      const seed = Math.random();
      const board = ArabiaTerraBoard.newInstance({
        ...DEFAULT_GAME_OPTIONS,
        shuffleMapOption: true,
      },
      new SeededRandom(seed));
      const reservedSpaces = board.volcanicSpaceIds.map((id) => board.getSpaceOrThrow(id).spaceType);
      expect(reservedSpaces, `for seed ${seed}`).deep.eq([SpaceType.COVE, SpaceType.LAND, SpaceType.LAND, SpaceType.LAND]);
    }
  });

  it('Randomized maps do not have spaces bonuses on restricted spaces #6593', () => {
    for (let idx = 0; idx < 500; idx++) {
      const seed = Math.random();
      const board = AmazonisPlanitiaFanBoard.newInstance({
        ...DEFAULT_GAME_OPTIONS,
        shuffleMapOption: true,
      },
      new SeededRandom(seed));
      expect(board.getSpaces(SpaceType.RESTRICTED)[0].bonus).is.empty;
    }
  });

  it('Venera base spot shows when Pathfinders, Venus & Turmoil are all in play', () => {
    const board = TharsisBoard.newInstance({
      ...DEFAULT_GAME_OPTIONS,
      expansions: {...DEFAULT_GAME_OPTIONS.expansions, pathfinders: true, venus: true, turmoil: true},
    },
    new SeededRandom(0));
    expect(board.getSpaceOrThrow('c78')).to.not.be.undefined;
  });

  it('Venera base spot does not show when Turmoil is not in play', () => {
    const board = TharsisBoard.newInstance({
      ...DEFAULT_GAME_OPTIONS,
      expansions: {...DEFAULT_GAME_OPTIONS.expansions, pathfinders: true, venus: true, turmoil: false},
    },
    new SeededRandom(0));
    expect(() => board.getSpaceOrThrow('c78')).to.throw();
  });

  it('Venera base spot shows when added to deck, even when Pathfinders is not in play', () => {
    const board = TharsisBoard.newInstance({
      ...DEFAULT_GAME_OPTIONS,
      expansions: {...DEFAULT_GAME_OPTIONS.expansions, pathfinders: false, venus: true, turmoil: true},
      includedCards: [CardName.VENERA_BASE],
    },
    new SeededRandom(0));
    expect(board.getSpaceOrThrow('c78')).to.not.be.undefined;
  });

  it('tilesPerRow parameter is respected', () => {
    const builder = new BoardBuilder(DEFAULT_GAME_OPTIONS, new SeededRandom(0), [3, 4, 5, 4, 3]);
    builder.row((r) => r.land().land().land());
    builder.row((r) => r.land().land().land().land());
    builder.row((r) => r.land().land().land().land().land());
    builder.row((r) => r.land().land().land().land());
    builder.row((r) => r.land().land().land());
    const spaces = builder.build().filter((s) => s.spaceType !== SpaceType.COLONY);
    expect(spaces).has.length(19);

    // Row 0: 3 tiles, xOffset = 5-3 = 2, x in {2, 3, 4}
    const row0 = spaces.filter((s) => s.y === 0);
    expect(row0).has.length(3);
    expect(row0.map((s) => s.x)).to.have.members([2, 3, 4]);

    // Row 2: 5 tiles, xOffset = 0, x in {0..4}
    const row2 = spaces.filter((s) => s.y === 2);
    expect(row2).has.length(5);
    expect(row2.map((s) => s.x)).to.have.members([0, 1, 2, 3, 4]);

    // Row 4: 3 tiles, xOffset = 2, x in {2, 3, 4}
    const row4 = spaces.filter((s) => s.y === 4);
    expect(row4).has.length(3);
    expect(row4.map((s) => s.x)).to.have.members([2, 3, 4]);
  });
});
