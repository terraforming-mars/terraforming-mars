import {expect} from 'chai';
import {VastitasBorealisBoard} from '../../src/server/boards/VastitasBorealisBoard';
import {addGreenery, runAllActions, setTemperature} from '../TestingUtils';
import {BoardName} from '../../src/common/boards/BoardName';
import {testGame} from '../TestGame';
import {SpaceBonus} from '../../src/common/boards/SpaceBonus';
import {SelectParty} from '../../src/server/inputs/SelectParty';
import {DEFAULT_GAME_OPTIONS} from '../../src/server/game/GameOptions';
import {SeededRandom} from '../../src/common/utils/Random';
import {TileType} from '../../src/common/TileType';
import {toID} from '../../src/common/utils/utils';
import {cast} from '../../src/common/utils/utils';
import {KaguyaTech} from '../../src/server/cards/promo/KaguyaTech';
import {Turmoil} from '../../src/server/turmoil/Turmoil';

describe('VastitasBorealisBoard', () => {
  it('sanity test', () => {
    const board = VastitasBorealisBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));
    expect(board.spaces).to.deep.eq([
      {id: 'c01', spaceType: 'colony', x: -1, y: -1, bonus: [], edge: false},
      {id: 'c02', spaceType: 'colony', x: -1, y: -1, bonus: [], edge: false},
      {id: '03', spaceType: 'land', x: 4, y: 0, bonus: [2], edge: true},
      {id: '04', spaceType: 'land', x: 5, y: 0, bonus: [], edge: true},
      {id: '05', spaceType: 'land', x: 6, y: 0, bonus: [1], edge: true, volcanic: true},
      {id: '06', spaceType: 'land', x: 7, y: 0, bonus: [], edge: true},
      {id: '07', spaceType: 'land', x: 8, y: 0, bonus: [], edge: true},
      {id: '08', spaceType: 'land', x: 3, y: 1, bonus: [2, 2], edge: true},
      {id: '09', spaceType: 'land', x: 4, y: 1, bonus: [2, 2], edge: false},
      {id: '10', spaceType: 'land', x: 5, y: 1, bonus: [], edge: false},
      {id: '11', spaceType: 'land', x: 6, y: 1, bonus: [], edge: false},
      {id: '12', spaceType: 'land', x: 7, y: 1, bonus: [2], edge: false},
      {id: '13', spaceType: 'land', x: 8, y: 1, bonus: [3], edge: true, volcanic: true},
      {id: '14', spaceType: 'land', x: 2, y: 2, bonus: [3], edge: true},
      {id: '15', spaceType: 'ocean', x: 3, y: 2, bonus: [2, 2], edge: false},
      {id: '16', spaceType: 'ocean', x: 4, y: 2, bonus: [2, 2], edge: false},
      {id: '17', spaceType: 'land', x: 5, y: 2, bonus: [2, 2], edge: false},
      {id: '18', spaceType: 'land', x: 6, y: 2, bonus: [2], edge: false},
      {id: '19', spaceType: 'land', x: 7, y: 2, bonus: [], edge: false},
      {id: '20', spaceType: 'land', x: 8, y: 2, bonus: [], edge: true},
      {id: '21', spaceType: 'land', x: 1, y: 3, bonus: [1, 1], edge: true, volcanic: true},
      {id: '22', spaceType: 'land', x: 2, y: 3, bonus: [0], edge: false},
      {id: '23', spaceType: 'ocean', x: 3, y: 3, bonus: [2, 2], edge: false},
      {id: '24', spaceType: 'land', x: 4, y: 3, bonus: [2], edge: false},
      {id: '25', spaceType: 'land', x: 5, y: 3, bonus: [], edge: false},
      {id: '26', spaceType: 'land', x: 6, y: 3, bonus: [3], edge: false},
      {id: '27', spaceType: 'land', x: 7, y: 3, bonus: [2], edge: false},
      {id: '28', spaceType: 'land', x: 8, y: 3, bonus: [16], edge: true},
      {id: '29', spaceType: 'land', x: 0, y: 4, bonus: [], edge: true},
      {id: '30', spaceType: 'land', x: 1, y: 4, bonus: [], edge: false},
      {id: '31', spaceType: 'ocean', x: 2, y: 4, bonus: [2], edge: false},
      {id: '32', spaceType: 'land', x: 3, y: 4, bonus: [2, 2], edge: false},
      {id: '33', spaceType: 'land', x: 4, y: 4, bonus: [18], edge: false},
      {id: '34', spaceType: 'ocean', x: 5, y: 4, bonus: [2, 2], edge: false},
      {id: '35', spaceType: 'ocean', x: 6, y: 4, bonus: [2, 2], edge: false},
      {id: '36', spaceType: 'ocean', x: 7, y: 4, bonus: [2, 2], edge: false},
      {id: '37', spaceType: 'land', x: 8, y: 4, bonus: [3, 3], edge: true},
      {id: '38', spaceType: 'land', x: 1, y: 5, bonus: [3, 3], edge: true},
      {id: '39', spaceType: 'land', x: 2, y: 5, bonus: [], edge: false},
      {id: '40', spaceType: 'land', x: 3, y: 5, bonus: [2], edge: false},
      {id: '41', spaceType: 'ocean', x: 4, y: 5, bonus: [4, 4], edge: false},
      {id: '42', spaceType: 'ocean', x: 5, y: 5, bonus: [4, 4, 2], edge: false},
      {id: '43', spaceType: 'ocean', x: 6, y: 5, bonus: [3], edge: false},
      {id: '44', spaceType: 'land', x: 7, y: 5, bonus: [2], edge: false},
      {id: '45', spaceType: 'land', x: 8, y: 5, bonus: [0, 0], edge: true},
      {id: '46', spaceType: 'land', x: 2, y: 6, bonus: [0], edge: true, volcanic: true},
      {id: '47', spaceType: 'land', x: 3, y: 6, bonus: [1], edge: false},
      {id: '48', spaceType: 'ocean', x: 4, y: 6, bonus: [], edge: false},
      {id: '49', spaceType: 'ocean', x: 5, y: 6, bonus: [4, 4], edge: false},
      {id: '50', spaceType: 'land', x: 6, y: 6, bonus: [2, 2], edge: false},
      {id: '51', spaceType: 'land', x: 7, y: 6, bonus: [2], edge: false},
      {id: '52', spaceType: 'land', x: 8, y: 6, bonus: [], edge: true},
      {id: '53', spaceType: 'land', x: 3, y: 7, bonus: [2], edge: true},
      {id: '54', spaceType: 'land', x: 4, y: 7, bonus: [], edge: false},
      {id: '55', spaceType: 'land', x: 5, y: 7, bonus: [2], edge: false},
      {id: '56', spaceType: 'land', x: 6, y: 7, bonus: [2, 1], edge: false},
      {id: '57', spaceType: 'land', x: 7, y: 7, bonus: [1], edge: false},
      {id: '58', spaceType: 'land', x: 8, y: 7, bonus: [2], edge: true},
      {id: '59', spaceType: 'land', x: 4, y: 8, bonus: [16], edge: true},
      {id: '60', spaceType: 'land', x: 5, y: 8, bonus: [], edge: true},
      {id: '61', spaceType: 'land', x: 6, y: 8, bonus: [3], edge: true},
      {id: '62', spaceType: 'land', x: 7, y: 8, bonus: [1], edge: true},
      {id: '63', spaceType: 'land', x: 8, y: 8, bonus: [0], edge: true},
    ]);
    expect(board.volcanicSpaceIds).deep.eq(['05', '13', '21', '46']);
  });

  it('Delegate bonuses work without Turmoil', () => {
    const [game, player] = testGame(2, {boardName: BoardName.VASTITAS_BOREALIS});
    const board = cast(game.board, VastitasBorealisBoard);
    const delegateSpace = board.spaces.filter((space) => space.bonus.includes(SpaceBonus.DELEGATE))[0];
    expect(board.getAvailableSpacesOnLand(player, {cost: 0})).includes(delegateSpace);

    addGreenery(player, delegateSpace.id);
    runAllActions(game);
    expect(player.popWaitingFor()).is.undefined;
  });

  it('Delegate bonuses work with Turmoil', () => {
    const [game, player] = testGame(2, {boardName: BoardName.VASTITAS_BOREALIS, expansions: {turmoil: true}});
    const board = cast(game.board, VastitasBorealisBoard);
    const delegateSpace = board.spaces.filter((space) => space.bonus.includes(SpaceBonus.DELEGATE))[0];
    expect(board.getAvailableSpacesOnLand(player, {cost: 0})).includes(delegateSpace);

    addGreenery(player, delegateSpace.id);
    runAllActions(game);
    cast(player.popWaitingFor(), SelectParty);
  });

  for (const run of [
    {reserve: 0, bonusMultiplier: 1, expected: {land: false, kaguyaTech: false}},
    {reserve: 1, bonusMultiplier: 1, expected: {land: true, kaguyaTech: true}},
    {reserve: 2, bonusMultiplier: 3, expected: {land: false, kaguyaTech: true}},
    {reserve: 3, bonusMultiplier: 3, expected: {land: true, kaguyaTech: true}},
  ] as const) {
    it('Delegate spaces need the delegates in reserve ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {boardName: BoardName.VASTITAS_BOREALIS, expansions: {turmoil: true}});
      const board = cast(game.board, VastitasBorealisBoard);
      const [emptySpace, greenerySpace] = board.spaces.filter((space) => space.bonus.includes(SpaceBonus.DELEGATE));
      addGreenery(player, greenerySpace.id);
      const turmoil = Turmoil.getTurmoil(game);
      while (turmoil.delegateReserve.get(player) > run.reserve) {
        turmoil.delegateReserve.remove(player);
      }
      player.megaCredits = 10;

      const land = board.getAvailableSpacesOnLand(player, {cost: 0, bonusMultiplier: run.bonusMultiplier});

      expect(land.includes(emptySpace)).eq(run.expected.land);
      expect(new KaguyaTech().canPlay(player) !== false).eq(run.expected.kaguyaTech);
    });
  }

  it('Grants temperature bonus', () => {
    const [game, player] = testGame(2, {boardName: BoardName.VASTITAS_BOREALIS});
    const board = cast(game.board, VastitasBorealisBoard);
    const space = board.spaces.find((space) => space.bonus.includes(SpaceBonus.TEMPERATURE))!;

    player.megaCredits = 3;
    expect(board.getAvailableSpacesOnLand(player).map(toID)).does.not.include(space.id);

    player.megaCredits = 4;
    expect(board.getAvailableSpacesOnLand(player).map(toID)).includes(space.id);
    expect(game.getTemperature()).eq(-30);

    game.addTile(player, space, {tileType: TileType.CITY});
    runAllActions(game);

    expect(player.megaCredits).eq(0);
    expect(game.getTemperature()).eq(-28);
  });

  it('Temperature space costs M€ when the temperature is maxed out', () => {
    const [game, player] = testGame(2, {boardName: BoardName.VASTITAS_BOREALIS});
    const space = game.board.spaces.find((space) => space.bonus.includes(SpaceBonus.TEMPERATURE))!;
    setTemperature(game, game.max.temperature);
    player.megaCredits = 4;

    game.addCity(player, space);
    runAllActions(game);

    expect(player.megaCredits).eq(0);
  });
});
