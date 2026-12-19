import {Tag} from '@/common/cards/Tag';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {SelectPaymentDeferred} from '@/server/deferredActions/SelectPaymentDeferred';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class CyanobacteriaPods extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.CYANOBACTERIA_PODS,
      tags: [Tag.MICROBE],

      behavior: {
        production: {plants: 2},
        stock: {plants: 2},
      },
      startingMegacredits: -6,

      metadata: {
        cardNumber: 'Y43',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.plants(2));
          b.plants(2).megacredits(-6);
        }),
        description: 'Increase your plant production 2 steps. Gain 2 plants. Pay 6 M€.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    return player.canAfford(6);
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new SelectPaymentDeferred(player, 6));
    return undefined;
  }
}
