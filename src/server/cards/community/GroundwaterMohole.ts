import {Tag} from '@/common/cards/Tag';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {Space} from '@/server/boards/Space';

export class GroundwaterMohole extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.GROUNDWATER_MOHOLE,
      tags: [Tag.BUILDING],

      behavior: {
        production: {steel: 1},
        stock: {heat: 3},
      },

      metadata: {
        cardNumber: 'Y24',
        renderData: CardRenderer.builder((b) => {
          b.oceans(1).asterix().br;
          b.production((pb) => pb.steel(1));
          b.heat(3);
        }),
        description: 'Place an ocean tile on an area where you gain steel as a placement bonus. Increase your steel production 1 step. Gain 3 heat.',
      },
    });
  }

  /* Empty land and ocean areas that have a steel placement bonus. */
  private availableSpaces(player: IPlayer): Array<Space> {
    const board = player.game.board;
    return [...board.getAvailableSpacesOnLand(player), ...board.getAvailableSpacesForOcean(player)]
      .filter((space) => space.bonus.includes(SpaceBonus.STEEL));
  }

  public override bespokeCanPlay(player: IPlayer) {
    // TODO(kberg): Should add a warning of you can't place an ocean.
    return !player.game.canAddOcean() || this.availableSpaces(player).length > 0;
  }

  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      if (!player.game.canAddOcean()) {
        return undefined;
      }
      return new SelectSpace('Select a space with a steel placement bonus for an ocean', this.availableSpaces(player))
        .andThen((space) => {
          player.game.addOcean(player, space);
          return undefined;
        });
    });
    return undefined;
  }
}
