import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {IPlayer} from '../../IPlayer';
import {CardName} from '../../../common/cards/CardName';
import {IActionCard, ICard, isIActionCard, isIHasCheckLoops} from '../ICard';
import {SelectCard} from '../../inputs/SelectCard';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {uppercase} from '../Options';

export class ProjectInspection extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.PROJECT_INSPECTION,
      cost: 0,

      metadata: {
        cardNumber: 'X02',
        renderData: CardRenderer.builder((b) => {
          b.text('Use a card action that has been used this generation.', {size: Size.SMALL, uppercase});
        }),
      },
    });
  }

  /*
   * Lists the actions used this generation that can act again once this card has left the hand.
   *
   * The engine plays a card before taking it from the hand, so an action that needs cards in hand
   * (Ceres Tech Market) must not count this one.
   */
  private getActionCards(player: IPlayer): Array<IActionCard & ICard> {
    const index = player.cardsInHand.indexOf(this);
    if (index === -1) {
      return this.getActionCardsNow(player);
    }
    player.cardsInHand.splice(index, 1);
    try {
      return this.getActionCardsNow(player);
    } finally {
      player.cardsInHand.splice(index, 0, this);
    }
  }

  // This matches Viron.getActionCards.
  private getActionCardsNow(player: IPlayer): Array<IActionCard & ICard> {
    const result = [];

    for (const playedCard of player.tableau) {
      if (playedCard === this) {
        continue;
      }
      if (!isIActionCard(playedCard)) {
        continue;
      }
      if (isIHasCheckLoops(playedCard) && playedCard.getCheckLoops() >= 2) {
        continue;
      }
      if (player.actionsThisGeneration.has(playedCard.name) && playedCard.canAct(player)) {
        result.push(playedCard);
      }
    }
    return result;
  }

  public override bespokeCanPlay(player: IPlayer): boolean {
    return this.getActionCards(player).length > 0;
  }

  public override bespokePlay(player: IPlayer) {
    const actionCards = this.getActionCards(player);
    if (actionCards.length === 0 ) {
      return undefined;
    }
    return new SelectCard<IActionCard & ICard>(
      'Perform an action from a played card again',
      'Take action',
      actionCards)
      .andThen(([card]) => {
        const foundCard = card;
        player.game.log('${0} used ${1} action with ${2}', (b) => b.player(player).card(foundCard).card(this));
        return foundCard.action(player);
      });
  }
}
