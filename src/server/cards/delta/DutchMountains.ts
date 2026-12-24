import {CardResource} from '@/common/CardResource';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Size} from '@/common/cards/render/Size';
import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {Card} from '@/server/cards/Card';
import {IActionCard} from '@/server/cards/ICard';
import {digit} from '@/server/cards/Options';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {DELTA_TRACK_TAGS, DeltaProjectExpansion} from '@/server/delta/DeltaProjectExpansion';
import {IPlayer} from '@/server/IPlayer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';

const rewardDescriptions: Partial<Record<Tag, string>> = {
  [Tag.BUILDING]: 'Gain 2 steel or 2 plants',
  [Tag.POWER]: 'Increase energy or heat production 1 step',
  [Tag.EARTH]: 'Increase M€ production 2 steps',
  [Tag.SPACE]: 'Increase titanium production 1 step',
  [Tag.SCIENCE]: 'Keep 2 of the top 4 cards',
  [Tag.PLANT]: 'Gain 1 plant per plant tag',
  [Tag.MICROBE]: 'Reuse a card action used this generation',
  [Tag.ANIMAL]: 'Add 2 animals to a card',
};

export class DutchMountains extends Card implements IActionCard {
  constructor() {
    super({
      name: CardName.DUTCH_MOUNTAINS,
      type: CardType.ACTIVE,
      cost: 13,
      tags: [Tag.EARTH],
      metadata: {
        cardNumber: 'DP04',
        description: 'Requires you to have advanced at least 4 steps on the Delta Project track.',
        renderData: CardRenderer.builder((b) => {
          b.action('Spend 3 energy to gain the bonus from your current step or a step you have passed on the Delta Project track, excluding the Jovian and VP steps.', (ab) => {
            ab.energy(3, {digit}).startAction.plate('Delta bonus', {size: Size.SMALL}).asterix();
          });
        }),
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer): boolean {
    return (player.deltaProjectData?.position ?? 0) >= 4;
  }

  public canAct(player: IPlayer): boolean {
    return player.energy >= 3 && player.deltaProjectData !== undefined;
  }

  public action(player: IPlayer) {
    player.stock.deduct(Resource.ENERGY, 3);
    // The Microbe step can reuse Dutch Mountains once the engine marks this action as used.
    player.defer(() => this.chooseReward(player));
    return undefined;
  }

  private rewardHasEffect(player: IPlayer, tag: Tag): boolean {
    switch (tag) {
    case Tag.PLANT:
      return player.tags.count(Tag.PLANT) > 0;
    case Tag.MICROBE:
      return DeltaProjectExpansion.getUsableUsedActionCards(player).length > 0;
    case Tag.ANIMAL:
      return player.getResourceCards(CardResource.ANIMAL).length > 0;
    default:
      return true;
    }
  }

  private chooseReward(player: IPlayer) {
    const position = player.deltaProjectData?.position ?? 0;
    const options = new OrOptions().setTitle(this.name);
    for (const [step, tag] of DELTA_TRACK_TAGS.slice(0, position + 1).entries()) {
      if (tag === undefined || tag === Tag.JOVIAN) {
        continue;
      }
      const description = rewardDescriptions[tag];
      if (description === undefined) {
        continue;
      }
      const option = new SelectOption(description, 'Gain bonus', this.rewardHasEffect(player, tag) ? undefined : ['noEffect']);
      options.options.push(option.andThen(() => {
        DeltaProjectExpansion.resolveReward(player, step);
        return undefined;
      }));
    }
    return options;
  }
}
