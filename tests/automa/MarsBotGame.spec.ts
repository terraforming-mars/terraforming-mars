import {expect} from 'chai';
import {BoardName} from '@/common/boards/BoardName';
import {Phase} from '@/common/Phase';
import {Game} from '@/server/Game';
import {IGame} from '@/server/IGame';
import {OrOptions} from '@/server/inputs/OrOptions';
import {testGame} from '../TestGame';
import {setTemperature} from '../TestingUtils';

/**
 * Plays a game to its end with a human who buys no cards and always passes.
 *
 * Generation `reloadAt` starts from its save, as after a server restart.
 */
function playToTheEnd(boardName: BoardName, reloadAt?: number): IGame {
  let [game] = testGame(1, {automa: {enabled: true}, boardName, skipInitialCardSelection: false});
  let saved = '';
  game.save = () => saved = JSON.stringify(game.serialize());
  // Warm enough for MarsBot to reach the ocean bonus at 0 °C on its own, with oceans left to place.
  setTemperature(game, -10);

  const [human] = game.players;
  human.process({type: 'initialCards', responses: [
    {type: 'card', cards: [human.dealtCorporationCards[0].name]},
    {type: 'card', cards: []},
  ]});
  while (game.phase !== Phase.END) {
    if (game.generation === reloadAt) {
      game = Game.deserialize(JSON.parse(saved));
      reloadAt = undefined;
    }
    const player = game.players[0];
    const input = player.getWaitingFor();
    if (input instanceof OrOptions) {
      const index = input.options.findIndex((option) => option.title === 'Pass for this generation');
      player.process({type: 'or', index, response: {type: 'option'}});
    } else {
      player.process({type: 'card', cards: []});
    }
  }
  return game;
}

/** What the save of `game` holds of MarsBot, once it is written as JSON. */
function savedMarsBot(game: IGame): unknown {
  return JSON.parse(JSON.stringify(game.marsBot!.serialize()));
}

describe('MarsBotGame', () => {
  for (const boardName of [BoardName.THARSIS, BoardName.HELLAS] as const) {
    it('plays to the end, the same with a reload on the way, on ' + boardName, () => {
      const game = playToTheEnd(boardName);
      const reloaded = playToTheEnd(boardName, 10);

      expect(game.getTemperature()).is.greaterThan(0);
      expect(savedMarsBot(reloaded)).deep.eq(savedMarsBot(game));
      expect(reloaded.players[0].getVictoryPoints()).deep.eq(game.players[0].getVictoryPoints());
    });
  }
});
