import {IAward} from '../IAward';
import {IPlayer} from '../../IPlayer';
import {Board, isSpecialTile} from '../../boards/Board';
import {TileType} from '../../../common/TileType';

export class Founder implements IAward {
  public readonly name = 'Founder';
  public readonly description = 'Have the most tiles adjacent to special tiles.';
  public readonly automaDescription = 'Tiles next to special tiles (Neural Instance counts for MarsBot)';

  public getScore(player: IPlayer): number {
    const boardScore = this.scoreBoard(player, player.game.board);
    const moon = player.game.moonData?.moon;
    const moonScore = moon === undefined ? 0 : this.scoreBoard(player, moon);
    return boardScore + moonScore;
  }

  private scoreBoard(player: IPlayer, board: Board): number {
    const specialTiles = board.spaces.filter((space) => {
      const tileType = space.tile?.tileType;
      // The Neural Instance tile is MarsBot's, so only MarsBot counts it as special (rulebook C p.9 and p.15).
      if (tileType === TileType.NEURAL_INSTANCE) {
        return player === player.game.marsBotPlayer;
      }
      return isSpecialTile(tileType);
    });
    const adjacentToSpecialSpaces = new Set(specialTiles.map((s) => board.getAdjacentSpaces(s)).flat());

    return board.spaces.filter(Board.ownedBy(player))
      .filter((space) => space.tile !== undefined)
      .filter((space) => adjacentToSpecialSpaces.has(space))
      .length;
  }
}
