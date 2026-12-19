import {Tag} from '@/common/cards/Tag';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {SelectPaymentDeferred} from '@/server/deferredActions/SelectPaymentDeferred';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class FortifiedOutpost extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.FORTIFIED_OUTPOST,
      tags: [Tag.CITY],

      behavior: {
        city: {},
        greenery: {},
      },
      startingMegacredits: -10,

      metadata: {
        cardNumber: 'Y11',
        renderData: CardRenderer.builder((b) => {
          b.city().greenery().br;
          b.megacredits(-10);
        }),
        description: 'Place a city tile. Place a greenery tile. Pay 10 M€.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    return player.canAfford(10);
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new SelectPaymentDeferred(player, 10));
    return undefined;
  }
}
