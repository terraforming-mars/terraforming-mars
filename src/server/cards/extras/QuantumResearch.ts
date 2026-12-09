import {CardName} from '../../../common/cards/CardName';
import {CardType} from '../../../common/cards/CardType';
import {Tag} from '../../../common/cards/Tag';
import {IPlayer} from '../../IPlayer';
import {Card} from '../Card';
import {IProjectCard} from '../IProjectCard';
import {CardRenderer} from '../render/CardRenderer';

export class QuantumResearch extends Card implements IProjectCard {
  constructor() {
    super({
      name: CardName.QUANTUM_RESEARCH,
      type: CardType.ACTIVE,
      tags: [Tag.WILD],
      cost: 9,
      requirements: {tag: Tag.SCIENCE, count: 3},
      victoryPoints: 1,

      metadata: {
        cardNumber: 'X-4',
        renderData: CardRenderer.builder((b) => {
          b.effect('When you buy a card to hand, you pay 1 M€ less for it.', (eb) => {
            eb.cards(1).startEffect.megacredits(-1);
          });
        }),
        description: 'Requires 3 science tags.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    player.cardCost = Math.max(0, player.cardCost - 1);
    return undefined;
  }
}
