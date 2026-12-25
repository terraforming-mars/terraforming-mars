import {Tag} from '@/common/cards/Tag';
import {TileType} from '@/common/TileType';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {SelectSpace} from '@/server/inputs/SelectSpace';

export class TharsisPrototypeCity extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.THARSIS_PROTOTYPE_CITY,
      tags: [Tag.POWER, Tag.BUILDING, Tag.CITY],

      behavior: {
        production: {megacredits: 1, energy: 1},
      },

      metadata: {
        cardNumber: 'Y23',
        renderData: CardRenderer.builder((b) => {
          b.city().asterix();
          b.production((pb) => pb.megacredits(1).energy(1));
        }),
        description: 'Place a city tile. Do not collect any placement bonuses. Increase your M€ and energy production 1 step each.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      const spaces = player.game.board.getAvailableSpacesForType(player, 'city');
      if (spaces.length === 0) {
        return undefined;
      }
      return new SelectSpace('Select space for city tile', spaces)
        .andThen((space) => {
          player.game.addTile(player, space, {tileType: TileType.CITY}, {placementBonuses: false});
          return undefined;
        });
    });
    return undefined;
  }
}
