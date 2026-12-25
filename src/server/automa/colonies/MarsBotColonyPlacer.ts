import {ColoniesHandler} from '../../colonies/ColoniesHandler';
import {IColony} from '../../colonies/IColony';
import {ColonyName} from '../../../common/colonies/ColonyName';
import {IMarsBot} from '../IMarsBot';

/** Builds MarsBot's colonies and adds colony tiles to the game (rulebook C, p.4-5). */
export class MarsBotColonyPlacer {
  constructor(private readonly marsBot: IMarsBot) {}

  /**
   * Picks a colony tile for MarsBot to build on by revealing a project card.
   *
   * Returns undefined when no tile is eligible.
   */
  public selectColony(): IColony | undefined {
    const colonies = this.marsBot.player.colonies.getPlayableColonies();
    if (colonies.length === 0) {
      return undefined;
    }
    return this.marsBot.breakTie(colonies);
  }

  /**
   * Adds one of the colony tiles left out of the game to it, picked the way Expedited Construction picks one
   * (rulebook C, p.4; Aridor's setup).
   *
   * Returns the added tile, or undefined when every tile is already in play.
   */
  public addRandomTile(): IColony | undefined {
    const game = this.marsBot.game;
    if (game.discardedColonies.length === 0) {
      return undefined;
    }
    const colony = this.marsBot.breakTie(game.discardedColonies);
    ColoniesHandler.addTileToGame(game, colony);
    // Every colony tile in a MarsBot game starts active, Titan, Enceladus and Miranda included (rulebook C, p.4)
    colony.isActive = true;
    game.log('${0} added a new Colony tile: ${1}', (b) => b.player(this.marsBot.player).colony(colony));
    return colony;
  }

  /**
   * Builds a colony for MarsBot on `colony`.
   *
   * MarsBot ignores the tile's printed reward and stores 2 resources in the tile's storage area instead.
   * Europa places an ocean, or takes a Failed Action when none fits. Titan gives 2
   * floaters.
   */
  public place(colony: IColony): void {
    const marsBot = this.marsBot;
    const game = marsBot.game;
    const colonyName = colony.name;

    colony.addColony(marsBot.player);
    marsBot.notifyColonyPlaced();

    if (colonyName === ColonyName.EUROPA) {
      // The colony is placed either way (no build bonus, the ocean is the reward). Only the ocean
      // gives way to a Failed Action when none fits (rulebook C, p.5).
      marsBot.placeOcean();
      return;
    }

    if (colonyName === ColonyName.TITAN) {
      if (game.gameOptions.expansions.venus) {
        game.log('${0} gains 2 floaters for its colony on ${1}', (b) => b.player(marsBot.player).colony(colony));
      } else {
        game.log('${0} gains 2 floaters in Titan storage for its colony on ${1}', (b) => b.player(marsBot.player).colony(colony));
      }
      marsBot.addFloaters(2);
      return;
    }

    game.log('${0} gains 2 resources in storage for its colony on ${1}', (b) => b.player(marsBot.player).colony(colony));
    marsBot.shippingBoard.add(colonyName, 2);
  }
}
