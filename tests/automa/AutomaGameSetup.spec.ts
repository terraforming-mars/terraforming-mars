import {expect} from 'chai';
import {testGame} from '../TestGame';
import {addCity} from '../TestingUtils';
import {BoardName} from '@/common/boards/BoardName';
import {Game} from '@/server/Game';
import {HELLAS_MARSBOT_BOARD} from '@/server/automa/boards/HellasMarsBot';
import {THARSIS_MARSBOT_BOARD} from '@/server/automa/boards/TharsisMarsBot';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {PartyName} from '@/common/turmoil/PartyName';
import {DELEGATES_PER_PLAYER} from '@/common/constants';

describe('AutomaGameSetup', () => {
  it('plays a one player automa game against MarsBot instead of the solo rules', () => {
    const [game, human] = testGame(1, {automa: {enabled: true}});

    const botPlayer = game.marsBotPlayer!;
    expect(game.players).deep.eq([human]);
    expect(game.playersPlusMarsBot).deep.eq([human, botPlayer]);
    expect(botPlayer.game).eq(game);
    expect(game.gameMode).eq('automa');
    const tiledSpaces = game.board.spaces.filter((space) => space.tile !== undefined);
    expect(tiledSpaces).is.empty;
  });

  it('keeps what MarsBot owns when the game is loaded', () => {
    const [game] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});
    const botPlayer = game.marsBotPlayer!;
    const city = addCity(botPlayer);
    Turmoil.getTurmoil(game).sendDelegateToParty(botPlayer, PartyName.GREENS, game);
    game.claimedMilestones.push({milestone: game.milestones[0], player: botPlayer});
    game.fundedAwards.push({award: game.awards[0], player: botPlayer});

    const loaded = Game.deserialize(game.serialize());

    const loadedBot = loaded.marsBotPlayer!;
    expect(loaded.board.getSpaceOrThrow(city.id).player).eq(loadedBot);
    const turmoil = Turmoil.getTurmoil(loaded);
    expect(turmoil.getPartyByName(PartyName.GREENS).delegates.get(loadedBot)).eq(1);
    expect(turmoil.delegateReserve.get(loadedBot)).eq(DELEGATES_PER_PLAYER - 1);
    expect(loaded.claimedMilestones[0].player).eq(loadedBot);
    expect(loaded.fundedAwards[0].player).eq(loadedBot);
  });

  for (const run of [
    {modularMA: false, expected: HELLAS_MARSBOT_BOARD},
    {modularMA: true, expected: THARSIS_MARSBOT_BOARD},
  ] as const) {
    it('gives MarsBot the board of the map, or Tharsis with the Milestones & Awards expansion, modularMA: ' + run.modularMA, () => {
      const [game] = testGame(1, {automa: {enabled: true}, boardName: BoardName.HELLAS, modularMA: run.modularMA});

      expect(game.marsBot!.marsBotBoard.definitions).eq(run.expected);
    });
  }

  it("keeps the TR, trade fleets and VP history of MarsBot's player when the game is loaded", () => {
    const [game] = testGame(1, {automa: {enabled: true}});
    const botPlayer = game.marsBotPlayer!;
    botPlayer.setTerraformRating(31);
    botPlayer.colonies.setFleetSize(2);
    botPlayer.victoryPointsByGeneration = [20, 24];

    const loadedBot = Game.deserialize(game.serialize()).marsBot!.player;

    const actual = {tr: loadedBot.terraformRating, fleets: loadedBot.colonies.getFleetSize(), vp: loadedBot.victoryPointsByGeneration};
    expect(actual).deep.eq({tr: 31, fleets: 2, vp: [20, 24]});
  });
});
