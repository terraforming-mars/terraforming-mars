import {CanAffordOptions, IPlayer} from '../../IPlayer';
import {PreludeCard} from '../prelude/PreludeCard';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {Tag} from '../../../common/cards/Tag';
import {CardResource} from '../../../common/CardResource';
import {digit} from '../Options';
import {floaterCards} from '../venusNext/floaterCards';
import {AltSecondaryTag} from '../../../common/cards/render/AltSecondaryTag';
import {Size} from '@/common/cards/render/Size';

export class AtmosphericEnhancers extends PreludeCard {
  constructor() {
    super({
      name: CardName.ATMOSPHERIC_ENHANCERS,
      tags: [Tag.VENUS],

      behavior: {
        or: {
          behaviors: [
            {global: {temperature: 2}, title: 'Raise the temperature 2 steps'},
            {global: {oxygen: 2}, title: 'Raise the oxygen level 2 steps'},
            {global: {venus: 2}, title: 'Raise the Venus scale level 2 steps'},
          ],
        },
      },

      metadata: {
        cardNumber: 'P44',
        renderData: CardRenderer.builder((b) => {
          b.temperature(2, {digit, size: Size.SMALL}).slash().oxygen(2, {digit, size: Size.SMALL}).slash().venus(2, {digit, size: Size.SMALL}).br;
          b.cards(2, {secondaryTag: AltSecondaryTag.FLOATER});
        }),
        description: 'Raise temperature 2 steps, or raise oxygen 2 steps, or raise Venus 2 steps. Draw 2 cards with floater icons.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer, canAffordOptions: CanAffordOptions) {
    return (
      player.canAfford(canAffordOptions, {oxygen: 2}) ||
      player.canAfford(canAffordOptions, {temperature: 2}) ||
      player.canAfford(canAffordOptions, {venus: 2})
    );
  }

  public override bespokePlay(player: IPlayer) {
    player.drawCard(2, {
      include: (card) => floaterCards.has(card.name) || card.resourceType === CardResource.FLOATER,
    });
    return undefined;
  }
}
