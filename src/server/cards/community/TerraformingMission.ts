import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {SelectPaymentDeferred} from '@/server/deferredActions/SelectPaymentDeferred';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class TerraformingMission extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.TERRAFORMING_MISSION,

      behavior: {
        ocean: {},
        stock: {plants: 8, heat: 8},
      },
      startingMegacredits: -12,

      metadata: {
        cardNumber: 'Y29',
        renderData: CardRenderer.builder((b) => {
          b.oceans(1);
          b.plants(8).heat(8);
          b.megacredits(-12);
        }),
        description: 'Place an ocean tile. Gain 8 plants and 8 heat. Pay 12 M€.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    return player.canAfford(12);
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new SelectPaymentDeferred(player, 12));
    return undefined;
  }
}
