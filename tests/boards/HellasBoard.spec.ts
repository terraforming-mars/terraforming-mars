import {expect} from 'chai';
import {testGame} from '../TestGame';
import {IGame} from '../../src/server/IGame';
import {TestPlayer} from '../TestPlayer';
import {BoardName} from '../../src/common/boards/BoardName';
import {SpaceName} from '../../src/common/boards/SpaceName';
import {HellasBoard} from '../../src/server/boards/HellasBoard';
import {maxOutOceans, runAllActions, setTemperature} from '../TestingUtils';
import {DEFAULT_GAME_OPTIONS} from '../../src/server/game/GameOptions';
import {SeededRandom} from '../../src/common/utils/Random';
import {Manutech} from '../../src/server/cards/venusNext/Manutech';
import {DomedCrater} from '../../src/server/cards/base/DomedCrater';
import {Resource} from '../../src/common/Resource';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {cast, toID} from '../../src/common/utils/utils';
import {CardName} from '@/common/cards/CardName';
import {TileType} from '@/common/TileType';
import {newProjectCard} from '@/server/createCard';

describe('HellasBoard', () => {
  let board: HellasBoard;
  let game: IGame;
  let player: TestPlayer;

  beforeEach(() => {
    [game, player/* , player2 */] = testGame(2, {boardName: BoardName.HELLAS, expansions: {ares: true}});
    board = cast(game.board, HellasBoard);
  });

  it('sanity test', () => {
    const board = HellasBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));
    expect(board.spaces).to.deep.eq([
      {id: 'c01', spaceType: 'colony', x: -1, y: -1, bonus: [], edge: false},
      {id: 'c02', spaceType: 'colony', x: -1, y: -1, bonus: [], edge: false},
      {id: '03', spaceType: 'ocean', x: 4, y: 0, bonus: [2, 2], edge: true},
      {id: '04', spaceType: 'land', x: 5, y: 0, bonus: [2, 2], edge: true},
      {id: '05', spaceType: 'land', x: 6, y: 0, bonus: [2, 2], edge: true},
      {id: '06', spaceType: 'land', x: 7, y: 0, bonus: [2, 1], edge: true},
      {id: '07', spaceType: 'land', x: 8, y: 0, bonus: [2], edge: true},
      {id: '08', spaceType: 'ocean', x: 3, y: 1, bonus: [2, 2], edge: true},
      {id: '09', spaceType: 'land', x: 4, y: 1, bonus: [2, 2], edge: false},
      {id: '10', spaceType: 'land', x: 5, y: 1, bonus: [2], edge: false},
      {id: '11', spaceType: 'land', x: 6, y: 1, bonus: [2, 1], edge: false},
      {id: '12', spaceType: 'land', x: 7, y: 1, bonus: [2], edge: false},
      {id: '13', spaceType: 'land', x: 8, y: 1, bonus: [2], edge: true},
      {id: '14', spaceType: 'ocean', x: 2, y: 2, bonus: [2], edge: true},
      {id: '15', spaceType: 'land', x: 3, y: 2, bonus: [2], edge: false},
      {id: '16', spaceType: 'land', x: 4, y: 2, bonus: [1], edge: false},
      {id: '17', spaceType: 'land', x: 5, y: 2, bonus: [1], edge: false},
      {id: '18', spaceType: 'land', x: 6, y: 2, bonus: [], edge: false},
      {id: '19', spaceType: 'land', x: 7, y: 2, bonus: [2, 2], edge: false},
      {id: '20', spaceType: 'land', x: 8, y: 2, bonus: [2, 3], edge: true},
      {id: '21', spaceType: 'ocean', x: 1, y: 3, bonus: [2], edge: true},
      {id: '22', spaceType: 'land', x: 2, y: 3, bonus: [2], edge: false},
      {id: '23', spaceType: 'land', x: 3, y: 3, bonus: [1], edge: false},
      {id: '24', spaceType: 'land', x: 4, y: 3, bonus: [1, 1], edge: false},
      {id: '25', spaceType: 'land', x: 5, y: 3, bonus: [1], edge: false},
      {id: '26', spaceType: 'ocean', x: 6, y: 3, bonus: [2], edge: false},
      {id: '27', spaceType: 'ocean', x: 7, y: 3, bonus: [2], edge: false},
      {id: '28', spaceType: 'land', x: 8, y: 3, bonus: [2], edge: true},
      {id: '29', spaceType: 'land', x: 0, y: 4, bonus: [3], edge: true},
      {id: '30', spaceType: 'land', x: 1, y: 4, bonus: [], edge: false},
      {id: '31', spaceType: 'land', x: 2, y: 4, bonus: [], edge: false},
      {id: '32', spaceType: 'land', x: 3, y: 4, bonus: [1, 1], edge: false},
      {id: '33', spaceType: 'land', x: 4, y: 4, bonus: [], edge: false},
      {id: '34', spaceType: 'ocean', x: 5, y: 4, bonus: [3], edge: false},
      {id: '35', spaceType: 'ocean', x: 6, y: 4, bonus: [4, 4, 4], edge: false},
      {id: '36', spaceType: 'ocean', x: 7, y: 4, bonus: [], edge: false},
      {id: '37', spaceType: 'land', x: 8, y: 4, bonus: [2], edge: true},
      {id: '38', spaceType: 'land', x: 1, y: 5, bonus: [0], edge: true},
      {id: '39', spaceType: 'land', x: 2, y: 5, bonus: [], edge: false},
      {id: '40', spaceType: 'land', x: 3, y: 5, bonus: [1], edge: false},
      {id: '41', spaceType: 'land', x: 4, y: 5, bonus: [], edge: false},
      {id: '42', spaceType: 'land', x: 5, y: 5, bonus: [], edge: false},
      {id: '43', spaceType: 'ocean', x: 6, y: 5, bonus: [], edge: false},
      {id: '44', spaceType: 'ocean', x: 7, y: 5, bonus: [1], edge: false},
      {id: '45', spaceType: 'land', x: 8, y: 5, bonus: [], edge: true},
      {id: '46', spaceType: 'ocean', x: 2, y: 6, bonus: [0, 0], edge: true},
      {id: '47', spaceType: 'land', x: 3, y: 6, bonus: [], edge: false},
      {id: '48', spaceType: 'land', x: 4, y: 6, bonus: [], edge: false},
      {id: '49', spaceType: 'land', x: 5, y: 6, bonus: [3], edge: false},
      {id: '50', spaceType: 'land', x: 6, y: 6, bonus: [], edge: false},
      {id: '51', spaceType: 'land', x: 7, y: 6, bonus: [], edge: false},
      {id: '52', spaceType: 'land', x: 8, y: 6, bonus: [0], edge: true},
      {id: '53', spaceType: 'land', x: 3, y: 7, bonus: [1], edge: true},
      {id: '54', spaceType: 'land', x: 4, y: 7, bonus: [3], edge: false},
      {id: '55', spaceType: 'land', x: 5, y: 7, bonus: [4, 4], edge: false},
      {id: '56', spaceType: 'land', x: 6, y: 7, bonus: [4, 4], edge: false},
      {id: '57', spaceType: 'land', x: 7, y: 7, bonus: [0], edge: false},
      {id: '58', spaceType: 'land', x: 8, y: 7, bonus: [0], edge: true},
      {id: '59', spaceType: 'land', x: 4, y: 8, bonus: [], edge: true},
      {id: '60', spaceType: 'land', x: 5, y: 8, bonus: [4, 4], edge: true},
      {id: '61', spaceType: 'land', x: 6, y: 8, bonus: [5], edge: true},
      {id: '62', spaceType: 'land', x: 7, y: 8, bonus: [4, 4], edge: true},
      {id: '63', spaceType: 'land', x: 8, y: 8, bonus: [], edge: true},
    ]);
    expect(board.volcanicSpaceIds).is.empty;
  });

  it('Removes Hellas bonus ocean space if player cannot pay', () => {
    // Ensuring that HELLAS_OCEAN_TILE will be available for the test.
    expect(game.board.getSpaceOrThrow(SpaceName.HELLAS_OCEAN_TILE).tile).is.undefined;

    // Cannot afford
    player.megaCredits = 5;
    let availableSpacesOnLand = board.getAvailableSpacesOnLand(player);
    expect(availableSpacesOnLand.map(toID)).to.not.include(SpaceName.HELLAS_OCEAN_TILE);

    // Can afford
    player.megaCredits = 6;
    availableSpacesOnLand = board.getAvailableSpacesOnLand(player);
    expect(availableSpacesOnLand.map(toID)).to.include(SpaceName.HELLAS_OCEAN_TILE);
  });

  it('Calculate costs for Hellas ocean space with other costs (e.g. ares)', () => {
    // Cannot afford
    const oceanSpace = board.getSpaceOrThrow(SpaceName.HELLAS_OCEAN_TILE);
    const adjacentSpace = board.getAdjacentSpaces(oceanSpace)[0];
    adjacentSpace.adjacency = {bonus: [], cost: 3};

    player.megaCredits = 8;
    let availableSpacesOnLand = board.getAvailableSpacesOnLand(player);
    expect(availableSpacesOnLand.map(toID)).to.not.include(SpaceName.HELLAS_OCEAN_TILE);

    // Can afford
    player.megaCredits = 9;
    availableSpacesOnLand = board.getAvailableSpacesOnLand(player);
    expect(availableSpacesOnLand.map(toID)).to.include(SpaceName.HELLAS_OCEAN_TILE);
  });

  for (const run of [
    {cardName: CardName.CORPORATE_STRONGHOLD, megacredits: 5, steel: 6, expected: false},
    {cardName: CardName.CORPORATE_STRONGHOLD, megacredits: 6, steel: 6, expected: true},
    {cardName: CardName.ARTIFICIAL_LAKE, megacredits: 5, steel: 8, expected: false},
    {cardName: CardName.ARTIFICIAL_LAKE, megacredits: 6, steel: 8, expected: true},
  ] as const) {
    it('Steel does not pay for the ocean space ' + JSON.stringify(run), () => {
      for (const space of board.getNonReservedLandSpaces()) {
        if (space.id !== SpaceName.HELLAS_OCEAN_TILE) {
          space.tile = {tileType: TileType.GREENERY};
        }
      }

      // Artificial Lake needs -6 °C, and Corporate Stronghold energy production to decrease.
      setTemperature(game, -6);
      player.production.add(Resource.ENERGY, 1);

      player.megaCredits = run.megacredits;
      player.steel = run.steel;

      expect(player.canPlay(newProjectCard(run.cardName)!)).eq(run.expected);
    });
  }

  it('Cannot place on ocean space EVEN if Manutech can make up the difference - replicates #931', () => {
    player.playedCards.push(new Manutech());
    const domedCrater = new DomedCrater();
    player.production.add(Resource.ENERGY, 1);
    domedCrater.play(player);
    runAllActions(game);
    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    // This is still a bug because this ought to be true.
    expect(selectSpace.spaces.map(toID)).to.not.include(SpaceName.HELLAS_OCEAN_TILE);
  });

  it('Hellas bonus ocean space costs M€ when all oceans are placed', () => {
    maxOutOceans(player);
    player.megaCredits = 6;

    game.addCity(player, board.getSpaceOrThrow(SpaceName.HELLAS_OCEAN_TILE));
    runAllActions(game);

    expect(player.megaCredits).to.eq(0);
    expect(player.popWaitingFor()).is.undefined;
  });
});
