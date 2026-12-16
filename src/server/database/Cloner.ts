import {Game} from '../Game';
import {IGame} from '../IGame';
import {GameId, isPlayerId, SpectatorId} from '../../common/Types';
import {GameSetup} from '../GameSetup';
import {IPlayer} from '../IPlayer';
import {PlayerId} from '../../common/Types';
import {SerializedGame} from '../SerializedGame';
import {SerializedPlayer} from '../SerializedPlayer';
import {isObject, toID} from '../../common/utils/utils';
import {AutomaGameSetup} from '../automa/AutomaGameSetup';

export class Cloner {
  public static clone(
    newGameId: GameId,
    newSpectatorId: SpectatorId,
    players: Array<IPlayer>,
    firstPlayerId: PlayerId,
    serialized: SerializedGame): IGame {
    const serializedGameId: GameId = serialized.id;
    const serializedPlayerIds: Array<PlayerId> = serialized.players.map(toID);
    const playerIds: Array<PlayerId> = players.map(toID);
    if (serializedPlayerIds.length !== playerIds.length) {
      throw new Error(`Failing to clone from a ${serializedPlayerIds.length} game ${serializedGameId} to a ${playerIds.length} game.`);
    }
    Cloner.replacePlayerIds(serialized, serializedPlayerIds, playerIds);
    if (serializedPlayerIds.length === 1) {
      // The neutral player has a different ID in different games, and yet, it isn't serialized. So it gets a special case.
      Cloner.replacePlayerIds(
        serialized,
        [GameSetup.neutralPlayerFor(serializedGameId).id],
        [GameSetup.neutralPlayerFor(newGameId).id]);
      // MarsBot's ID is also derived from the game ID, and it isn't serialized either.
      Cloner.replacePlayerIds(
        serialized,
        [AutomaGameSetup.createMarsBotPlayer(serializedGameId).id],
        [AutomaGameSetup.createMarsBotPlayer(newGameId).id]);
    }
    serialized.id = newGameId;
    serialized.spectatorId = newSpectatorId;

    for (let idx = 0; idx < players.length; idx++) {
      this.updatePlayer(players[idx], serialized.players[idx]);
    }
    serialized.first = firstPlayerId;
    serialized.clonedGamedId = '#' + serializedGameId;
    serialized.createdTimeMs = new Date().getTime();
    const game = Game.deserialize(serialized);
    return game;
  }

  private static replacePlayerIds(obj: unknown, oldPlayerIds:Array<PlayerId>, newPlayerIds: Array<PlayerId>) {
    if (!isObject(obj)) {
      return;
    }
    for (const [key, val] of Object.entries(obj)) {
      if (isPlayerId(val)) {
        const idx = oldPlayerIds.indexOf(val);
        if (idx > -1) {
          Reflect.set(obj, key, newPlayerIds[idx]);
        }
      } else if (typeof val === 'object') {
        Cloner.replacePlayerIds(val, oldPlayerIds, newPlayerIds);
      }
    }
  }

  private static updatePlayer(from: IPlayer, to: SerializedPlayer) {
    // id is already copied over.
    to.color = from.color;
    to.name = from.name;
    // The source game's first save can have seat owners.
    to.user = from.user;

    // Handicap updates are only done during game set-up. So when cloning, adjust the
    // terraforming rating to the difference between the two handicaps.
    const terraformRatingDelta = Number(from.handicap) - Number(to.handicap);
    const newTerraformRating = Number(to.terraformRating) + terraformRatingDelta;
    to.terraformRating = newTerraformRating;
    // Also update the handicap to reflect appropriately.
    to.handicap = Number(from.handicap);
  }
}

