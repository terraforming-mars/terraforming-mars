import {IPlayer} from '../IPlayer';
import {SelectSpace} from '../inputs/SelectSpace';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {PlacementType} from '../boards/PlacementType';
import {Space} from '../boards/Space';
import {CardName} from '../../common/cards/CardName';
import {Message} from '../../common/logs/Message';

type Options = {
  title?: string | Message,
  on?: PlacementType,
  spaces?: ReadonlyArray<Space>,
  /** For Icy Impactors */
  creditedPlayer?: IPlayer,
};

export class PlaceOceanTile extends DeferredAction<Space | undefined> {
  private creditedPlayer: IPlayer;
  constructor(
    player: IPlayer,
    private options: Options = {}) {
    super(player, Priority.PLACE_OCEAN_TILE);
    this.creditedPlayer = this.options.creditedPlayer ?? this.player;
  }

  public execute() {
    if (!this.player.game.canAddOcean()) {
      const whales = this.creditedPlayer.tableau.get(CardName.WHALES);
      if (whales !== undefined) {
        this.player.addResourceTo(whales, {qty: 1, log: true});
      }
      const input = this.cb(undefined);
      this.player?.defer(input);
      return undefined;
    }

    let title = this.options.title ?? this.getTitle('ocean');
    let availableSpaces: ReadonlyArray<Space> = [];
    if (this.options.spaces !== undefined) {
      availableSpaces = this.options.spaces;
    } else {
      const on = this.options?.on || 'ocean';
      availableSpaces = this.getAvailableSpaces(on);
      title = this.options?.title ?? this.getTitle(on);
    }

    return new SelectSpace(title, availableSpaces)
      .andThen((space) => {
        this.creditedPlayer.game.addOcean(this.creditedPlayer, space);
        this.creditedPlayer.defer(this.cb(space));
        return undefined;
      });
  }

  // Returns the spaces where an ocean may be placed on `on`.
  private getAvailableSpaces(on: PlacementType) {
    const board = this.player.game.board;
    switch (on) {
    case 'land': return board.getAvailableSpacesOnLand(this.player, undefined, false);
    // Plain oceans pay no Ares adjacency or hazard costs, so skip the affordability filter
    // `getAvailableSpacesForType` applies.
    case 'ocean': return board.getAvailableSpacesForOcean(this.player);
    default: return board.getAvailableSpacesForType(this.player, on);
    }
  }

  private getTitle(type: PlacementType) {
    switch (type) {
    case 'ocean': return 'Select space for ocean tile';
    case 'land': return 'Select a land space to place an ocean tile';
    // case '': return 'Select space reserved for ocean to place greenery tile';
    default: throw new Error('unhandled type; ' + type);
    }
  }
}
