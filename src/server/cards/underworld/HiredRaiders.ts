import {Card} from '../Card';
import {IPlayer} from '../../IPlayer';
import {IProjectCard} from '../IProjectCard';
import {CardType} from '../../../common/cards/CardType';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {Resource} from '../../../common/Resource';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {all, uppercase} from '../Options';
import {message} from '../../logs/MessageBuilder';
import {Tag} from '../../../common/cards/Tag';
import {LogHelper} from '../../LogHelper';

export class HiredRaiders extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.HIRED_RAIDERS_UNDERWORLD,
      cost: 1,
      tags: [Tag.CRIME],

      metadata: {
        cardNumber: 'UX02',
        renderData: CardRenderer.builder((b) => {
          b.text('steal', {uppercase}).megacredits(4, {all})
            .plus().megacredits(1, {all}).slash().corruption();
        }),
        description: 'Steal up to 4 M€, plus 1 extra M€ for each corruption resource you have, from any player.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    const amount = 4 + (1 * player.underworldData.corruption);
    if (player.game.gameMode === 'solo') {
      player.megaCredits += amount;
      LogHelper.logStealFromNeutralPlayer(player, Resource.MEGACREDITS, amount);
    }

    const availableActions = new OrOptions();

    player.opponents.forEach((target) => {
      if (target.megaCredits > 0) {
        const amountStolen = Math.min(amount, target.megaCredits);
        const optionTitle = message('Steal ${0} M€ from ${1}', (b) => b.number(amountStolen).player(target));

        availableActions.options.push(new SelectOption(optionTitle).andThen(() => {
          target.attack(player, Resource.MEGACREDITS, amountStolen, {log: true, stealing: true});
          return undefined;
        }));
      }
    });

    if (availableActions.options.length > 0) {
      availableActions.options.push(new SelectOption('Do not steal'));
      return availableActions;
    }
    return undefined;
  }
}
