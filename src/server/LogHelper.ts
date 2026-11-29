import {Resource} from '../common/Resource';
import {IPlayer} from './IPlayer';
import {ICard} from './cards/ICard';
import {Space} from './boards/Space';
import {TileType, tileTypeToString} from '../common/TileType';
import {IColony} from './colonies/IColony';
import {CardResource} from '../common/CardResource';
import {From} from './logs/From';
import {SpaceType} from '@/common/boards/SpaceType';

export class LogHelper {
  static logAddResource(player: IPlayer, card: ICard, qty: number = 1, from?: From): void {
    if (from === undefined) {
      player.game.log('${0} added ${1}${2} to ${3}', (b) =>
        b.player(player).number(qty).cardResource(card.resourceType).card(card));
    } else {
      player.game.log('${0} added ${1}${2} to ${3} from ${4}', (b) =>
        b.player(player).number(qty).cardResource(card.resourceType).card(card).from(from));
    }
  }

  static logRemoveResource(player: IPlayer, card: ICard, qty: number = 1, effect: string): void {
    player.game.log('${0} removed ${1}${2} from ${3} to ${4}', (b) =>
      b.player(player).number(qty).cardResource(card.resourceType).card(card).string(effect));
  }

  static logTilePlacement(player: IPlayer, space: Space, tileType: TileType) {
    if (tileType === TileType.OCEAN) {
      if (this.shouldLogBoardTile(player, space)) {
        player.game.log('${0} placed :g:ocean: at ${1}', (b) =>
          b.player(player).space(space));
      }
      return;
    }
    this.logBoardTileAction(player, space, tileTypeToString[tileType] + ' tile');
  }

  private static shouldLogBoardTile(player: IPlayer, space: Space): boolean {
    // Skip off-grid tiles
    if (space.spaceType === SpaceType.COLONY) {
      return false;
    }
    // Skip solo play random tiles
    if (player.name === 'neutral') {
      return false;
    }
    return true;
  }

  static logBoardTileAction(player: IPlayer, space: Space, description: string, action: string = 'placed') {
    if (!this.shouldLogBoardTile(player, space)) {
      return;
    }

    player.game.log('${0} ${1} ${2} at ${3}', (b) =>
      b.player(player).string(action).string(description).space(space));
  }

  static logColonyTrackIncrease(player: IPlayer, colony: IColony, steps: number = 1) {
    player.game.log('${0} increased ${1} colony track ${2} step(s)', (b) =>
      b.player(player).colony(colony).number(steps));
  }

  static logColonyTrackDecrease(player: IPlayer, colony: IColony) {
    player.game.log('${0} decreased ${1} colony track 1 step', (b) =>
      b.player(player).colony(colony));
  }

  static logVenusIncrease(player: IPlayer, steps: number) {
    player.game.log('${0} raised the Venus scale ${1} step(s)', (b) => b.player(player).number(steps));
  }

  static logTemperatureIncrease(player: IPlayer, steps: number) {
    player.game.log('${0} raised the temperature ${1} step(s)', (b) => b.player(player).number(steps));
  }

  static logDrawnCards(player: IPlayer, cards: ReadonlyArray<ICard>, privateMessage: boolean = false) {
    const message = cards.length === 0 ? '${0} drew no cards' : '${0} drew ${1}';
    const options = privateMessage ? {reservedFor: player} : {};

    player.game.log(message, (b) => {
      if (privateMessage === false) {
        b.player(player);
      } else {
        b.string('You');
      }

      if (cards.length > 0) {
        b.cards(cards);
      }
    }, options);
  }

  static logRevealedCards(player: IPlayer, cards: ReadonlyArray<ICard>) {
    const message = cards.length === 0 ? '${0} revealed no cards' : '${0} revealed ${1}';
    player.game.log(message, (b) => {
      b.player(player);
      if (cards.length > 0) {
        b.cards(cards);
      }
    });
  }

  static logStealFromNeutralPlayer(player: IPlayer, resource: Resource, amount: number) {
    player.game.log('${0} stole ${1}${2} from the neutral player', (b) => b.player(player).number(amount).resource(resource));
  }

  public static logMoveResource(player: IPlayer, resource: CardResource, from: ICard, to: ICard) {
    player.game.log('${0} moved 1 ${1} from ${2} to ${3}.', (b) => b.player(player).cardResource(resource).card(from).card(to));
  }
}
