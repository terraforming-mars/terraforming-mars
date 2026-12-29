import {expect} from 'chai';
import {testGame} from '../TestGame';
import {runAllActions, setRulingParty} from '../TestingUtils';
import {BoardName} from '../../src/common/boards/BoardName';
import {SpaceName} from '../../src/common/boards/SpaceName';
import {PartyName} from '../../src/common/turmoil/PartyName';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {cast, toID} from '../../src/common/utils/utils';
import {TileType} from '../../src/common/TileType';
import {Payment} from '../../src/common/inputs/Payment';
import {Plantation} from '../../src/server/cards/base/Plantation';
import {ConvertPlants} from '../../src/server/cards/base/standardActions/ConvertPlants';
import {Psychrophiles} from '../../src/server/cards/prelude/Psychrophiles';
import * as constants from '../../src/common/constants';

// Regression coverage for https://github.com/terraforming-mars/terraforming-mars/issues/6195
describe('Hellas ocean bonus tile placement while Reds rule', () => {
  it('collects the Hellas fee before placing the bonus ocean tile', () => {
    const [game, player] = testGame(2, {boardName: BoardName.HELLAS, expansions: {turmoil: true}});
    setRulingParty(game, PartyName.REDS);

    const hellasSpace = game.board.getSpaceOrThrow(SpaceName.HELLAS_OCEAN_TILE);

    // Enough for everything this placement actually costs: 3 M€ Reds tax for the oxygen
    // increase, 6 M€ Hellas ocean fee, and 3 M€ Reds tax for the ocean's own TR increase.
    player.megaCredits = constants.REDS_RULING_POLICY_COST + constants.HELLAS_BONUS_OCEAN_COST + constants.REDS_RULING_POLICY_COST;

    game.addGreenery(player, hellasSpace);
    runAllActions(game);

    // Oxygen-tax (3) and the Hellas fee (6) are both auto-charged before the player is
    // ever asked where to place the bonus ocean tile.
    expect(player.megaCredits).to.eq(constants.REDS_RULING_POLICY_COST);

    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    const destination = selectSpace.spaces[0];
    expect(destination.tile, 'fee must be paid before a destination is offered').is.undefined;

    selectSpace.cb(destination);
    runAllActions(game);

    expect(destination.tile).is.not.undefined;
    expect(player.megaCredits).to.eq(0);
  });

  it('blocks the ocean placement instead of corrupting state when funds run out', () => {
    const [game, player] = testGame(2, {boardName: BoardName.HELLAS, expansions: {turmoil: true}});
    setRulingParty(game, PartyName.REDS);

    const hellasSpace = game.board.getSpaceOrThrow(SpaceName.HELLAS_OCEAN_TILE);

    // One short of the Hellas fee once the oxygen-increase Reds tax (3) is auto-charged
    // first.
    player.megaCredits = constants.REDS_RULING_POLICY_COST + constants.HELLAS_BONUS_OCEAN_COST - 1;

    game.addGreenery(player, hellasSpace);

    let thrown: Error | undefined;
    try {
      runAllActions(game);
    } catch (e) {
      thrown = e as Error;
    }

    // The fee payment fails before any ocean space is ever offered or placed, so the
    // board is left untouched instead of holding a tile nobody paid for.
    expect(thrown?.message).to.eq(`Player does not have ${constants.HELLAS_BONUS_OCEAN_COST} M€`);
    cast(player.getWaitingFor(), undefined);
    expect(game.board.getOceanSpaces().length).to.eq(0);
  });

  // Plantation costs 15 M€. The Hellas fee is 6 M€, and the Reds take 3 M€ for the oxygen and 3 M€ for the ocean.
  for (const run of [
    {megaCredits: 26, expected: false},
    {megaCredits: 27, expected: true},
  ] as const) {
    it('needs M€ for both the greenery and the ocean when only the Hellas space is left ' + JSON.stringify(run), () => {
      const [game, player, player2] = testGame(2, {boardName: BoardName.HELLAS, expansions: {turmoil: true}});
      setRulingParty(game, PartyName.REDS);
      for (const space of game.board.getAvailableSpacesOnLand(player2)) {
        if (space.id !== SpaceName.HELLAS_OCEAN_TILE) {
          game.simpleAddTile(player2, space, {tileType: TileType.GREENERY});
        }
      }
      player.tagsForTest = {science: 2};
      player.megaCredits = run.megaCredits;

      expect(player.canPlay(new Plantation())).eq(run.expected);
    });

    it('offers the Hellas space for a greenery ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {boardName: BoardName.HELLAS, expansions: {turmoil: true}});
      setRulingParty(game, PartyName.REDS);
      player.tagsForTest = {science: 2};
      player.megaCredits = run.megaCredits;

      player.checkPaymentAndPlayCard(new Plantation(), Payment.of({megacredits: 15}));
      runAllActions(game);

      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      expect(selectSpace.spaces.map(toID).includes(SpaceName.HELLAS_OCEAN_TILE)).eq(run.expected);
    });

    it('offers the Hellas space when converting plants ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {boardName: BoardName.HELLAS, expansions: {turmoil: true}});
      setRulingParty(game, PartyName.REDS);
      player.megaCredits = run.megaCredits - 15;

      const spaces = new ConvertPlants().action(player).spaces;
      expect(spaces.map(toID).includes(SpaceName.HELLAS_OCEAN_TILE)).eq(run.expected);
    });
  }

  it('refuses a payment that leaves too few M€ for the greenery and the ocean', () => {
    const [game, player, player2] = testGame(2, {boardName: BoardName.HELLAS, expansions: {turmoil: true}});
    setRulingParty(game, PartyName.REDS);
    for (const space of game.board.getAvailableSpacesOnLand(player2)) {
      if (space.id !== SpaceName.HELLAS_OCEAN_TILE) {
        game.simpleAddTile(player2, space, {tileType: TileType.GREENERY});
      }
    }
    const psychrophiles = new Psychrophiles();
    psychrophiles.resourceCount = 1;
    player.playedCards.push(psychrophiles);
    player.tagsForTest = {science: 2};
    player.megaCredits = 25;

    const plantation = new Plantation();
    expect(player.canPlay(plantation)).is.true;
    expect(() => player.checkPaymentAndPlayCard(plantation, Payment.of({megacredits: 15}))).to.throw('This payment leaves too few M€');
  });
});
