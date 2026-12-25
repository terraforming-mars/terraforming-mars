import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {CardName} from '@/common/cards/CardName';
import {IPlayer} from '@/server/IPlayer';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {IActionCard} from '@/server/cards/ICard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class Aristarchus extends CorporationCard implements ICorporationCard, IActionCard {
  constructor() {
    super({
      name: CardName.ARISTARCHUS,
      tags: [Tag.VENUS, Tag.EARTH, Tag.JOVIAN],
      startingMegaCredits: 33,

      metadata: {
        cardNumber: 'R50',
        description: 'You start with 33 M€.',
        renderData: CardRenderer.builder((b) => {
          b.br.br.br.br.br;
          b.megacredits(33);
          b.corpBox('action', (ce) => {
            ce.vSpace();
            ce.action('If you have exactly 0 M€, gain 10 M€.', (eb) => {
              eb.empty().startAction.megacredits(10).asterix();
            });
          });
        }),
      },
    });
  }

  public canAct(player: IPlayer): boolean {
    return player.megaCredits === 0;
  }

  public action(player: IPlayer) {
    player.stock.add(Resource.MEGACREDITS, 10, {log: true});
    return undefined;
  }
}
