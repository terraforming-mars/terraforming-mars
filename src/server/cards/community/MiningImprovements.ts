import {Tag} from '@/common/cards/Tag';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {SelectPaymentDeferred} from '@/server/deferredActions/SelectPaymentDeferred';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class MiningImprovements extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.MINING_IMPROVEMENTS,
      tags: [Tag.SCIENCE, Tag.BUILDING],

      behavior: {
        production: {steel: 1, titanium: 1},
      },
      startingMegacredits: -2,

      metadata: {
        cardNumber: 'Y28',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.steel(1).titanium(1));
          b.megacredits(-2);
        }),
        description: 'Increase your steel and titanium production 1 step each. Pay 2 M€.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    return player.canAfford(2);
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new SelectPaymentDeferred(player, 2));
    return undefined;
  }
}
