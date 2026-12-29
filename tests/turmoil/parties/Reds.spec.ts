import {expect} from 'chai';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {runAllActions, setRulingParty, addGreenery} from '../../TestingUtils';
import {REDS_BONUS_1, REDS_BONUS_2, REDS_POLICY_3} from '../../../src/server/turmoil/parties/Reds';
import {MoonExpansion} from '../../../src/server/moon/MoonExpansion';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {testGame} from '../../TestGame';
import {PartyName} from '../../../src/common/turmoil/PartyName';
import {cast} from '@/common/utils/utils';

describe('Reds', () => {
  let player: TestPlayer;
  let secondPlayer: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    [game, player, secondPlayer] = testGame(2, {expansions: {turmoil: true}});
  });

  it('Ruling bonus 1: The player(s) with the lowest TR gains 1 TR', () => {
    player.increaseTerraformRating();

    const secondPlayerInitialTR = secondPlayer.terraformRating;
    const bonus = REDS_BONUS_1;
    bonus.grant(game);
    expect(secondPlayer.terraformRating).to.eq(secondPlayerInitialTR + 1);
  });

  it('Ruling bonus 1: Ties for lowest TR are resolved correctly', () => {
    const initialPlayerTR = player.terraformRating;
    const bonus = REDS_BONUS_1;

    bonus.grant(game);
    expect(player.terraformRating).to.eq(initialPlayerTR + 1);
    expect(secondPlayer.terraformRating).to.eq(initialPlayerTR + 1);
  });

  it('Ruling bonus 2: The player(s) with the highest TR loses 1 TR', () => {
    player.increaseTerraformRating();

    const playerInitialTR = player.terraformRating;
    const bonus = REDS_BONUS_2;
    bonus.grant(game);
    expect(player.terraformRating).to.eq(playerInitialTR - 1);
  });

  it('Ruling bonus 2: Ties for highest TR are resolved correctly', () => {
    const initialPlayerTR = player.terraformRating;
    const bonus = REDS_BONUS_2;

    bonus.grant(game);
    expect(player.terraformRating).to.eq(initialPlayerTR - 1);
    expect(secondPlayer.terraformRating).to.eq(initialPlayerTR - 1);
  });

  it('Ruling bonus 1: Solo', () => {
    const [game, player] = testGame(1, {expansions: {turmoil: true}});

    player.setTerraformRating(20);
    REDS_BONUS_1.grant(game);
    expect(player.terraformRating).to.eq(21);

    REDS_BONUS_1.grant(game);
    expect(player.terraformRating).to.eq(21);
  });

  it('Ruling bonus 2: Solo', () => {
    const [game, player] = testGame(1, {expansions: {turmoil: true}});

    player.setTerraformRating(20);
    REDS_BONUS_2.grant(game);
    expect(player.terraformRating).to.eq(20);

    player.setTerraformRating(21);
    REDS_BONUS_2.grant(game);
    expect(player.terraformRating).to.eq(20);
  });

  it('Ruling bonus 1: MarsBot\'s TR counts', () => {
    const [game, human] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});
    const botPlayer = game.marsBotPlayer!;

    human.setTerraformRating(30);
    botPlayer.setTerraformRating(25);
    REDS_BONUS_1.grant(game);
    expect(human.terraformRating).to.eq(30);
    expect(botPlayer.terraformRating).to.eq(25);

    human.setTerraformRating(25);
    REDS_BONUS_1.grant(game);
    expect(human.terraformRating).to.eq(26);
    expect(botPlayer.terraformRating).to.eq(25);
  });

  it('Ruling bonus 2: MarsBot\'s TR counts', () => {
    const [game, human] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});
    const botPlayer = game.marsBotPlayer!;

    human.setTerraformRating(20);
    botPlayer.setTerraformRating(25);
    REDS_BONUS_2.grant(game);
    expect(human.terraformRating).to.eq(20);
    expect(botPlayer.terraformRating).to.eq(25);

    human.setTerraformRating(25);
    REDS_BONUS_2.grant(game);
    expect(human.terraformRating).to.eq(24);
    expect(botPlayer.terraformRating).to.eq(25);
  });

  it('Ruling policy 1: When you take an action that raises TR, you MUST pay 3 M€ per step raised', () => {
    setRulingParty(game, PartyName.REDS, 'rp01');

    player.megaCredits = 3;
    player.increaseTerraformRating();
    game.deferredActions.runNext();
    expect(player.megaCredits).to.eq(0);
  });

  it('Ruling policy 1: MarsBot raises its TR without paying', () => {
    const [game] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});
    const botPlayer = game.marsBotPlayer!;
    setRulingParty(game, PartyName.REDS, 'rp01');

    botPlayer.stock.megacredits = 3;
    botPlayer.setTerraformRating(20);
    botPlayer.increaseTerraformRating();
    runAllActions(game);
    expect(botPlayer.terraformRating).to.eq(21);
    expect(botPlayer.megaCredits).to.eq(3);
  });

  it('Ruling policy 2: When you place a tile, pay 3 M€ or as much as possible', () => {
    setRulingParty(game, PartyName.REDS, 'rp02');

    player.megaCredits = 3;
    addGreenery(player, '10');
    runAllActions(game);
    expect(player.megaCredits).to.eq(0);
  });

  it('Ruling policy 3: Pay 4 M€ to reduce a non-maxed global parameter 1 step', () => {
    setRulingParty(game, PartyName.REDS, 'rp03');

    const redsPolicy = REDS_POLICY_3;
    player.megaCredits = 7;
    game.increaseOxygenLevel(player, 1);
    expect(game.getOxygenLevel()).to.eq(1);

    expect(redsPolicy.canAct(player)).to.be.true;
    redsPolicy.action(player);
    game.deferredActions.runNext();

    expect(player.megaCredits).to.eq(3);
    expect(game.getOxygenLevel()).to.eq(0);
    expect(redsPolicy.canAct(player)).to.be.false;
  });

  it('Ruling policy 3: Pay 4 M€ to reduce a non-maxed global parameter 1 step: Moon', () => {
    // Reset the whole game infrastructure to include the Moon
    [game, player, secondPlayer] = testGame(2, {expansions: {turmoil: true, moon: true}});
    setRulingParty(game, PartyName.REDS, 'rp03');

    const redsPolicy = REDS_POLICY_3;
    player.megaCredits = 7;

    MoonExpansion.raiseHabitatRate(secondPlayer, 1);
    MoonExpansion.raiseMiningRate(secondPlayer, 1);
    MoonExpansion.raiseLogisticRate(secondPlayer, 1);

    expect(redsPolicy.canAct(player)).to.be.true;
    redsPolicy.action(player);
    runAllActions(game);

    const options = cast(player.getWaitingFor(), OrOptions);

    // This is hard-coding that the first moon option is the Colony one. meh.
    options.options[0].cb();
    expect(MoonExpansion.moonData(game).habitatRate).eq(0);
    expect(MoonExpansion.moonData(game).miningRate).eq(1);
    expect(MoonExpansion.moonData(game).logisticRate).eq(1);
  });

  it('Ruling policy 4: When you raise a global parameter, decrease your M€ production 1 step per step raised if possible', () => {
    setRulingParty(game, PartyName.REDS, 'rp04');

    game.increaseOxygenLevel(player, 1);
    expect(player.production.megacredits).to.eq(-1);
  });
});
