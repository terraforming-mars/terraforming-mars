import {PreludeCard} from '../prelude/PreludeCard';
import {CanAffordOptions, IPlayer} from '../../IPlayer';
import {CardName} from '../../../common/cards/CardName';
import {Resource} from '../../../common/Resource';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {CardType} from '../../../common/cards/CardType';
import {uppercase} from '../Options';
import {SelectOption} from '../../inputs/SelectOption';
import {message} from '../../logs/MessageBuilder';

export class HeadStart extends PreludeCard {
  constructor() {
    super({
      name: CardName.HEAD_START,

      behavior: {
        stock: {
          steel: 2,
        },
      },

      metadata: {
        cardNumber: 'X43',
        renderData: CardRenderer.builder((b) => {
          b.steel(2).br;
          b.text('GAIN 2 STEEL.', {size: Size.TINY, uppercase, isBold: false}).br;
          b.megacredits(1, {text: '?'}).br;
          b.text('GAIN 2 M€ PER PROJECT CARD YOU HAVE IN HAND.', {size: Size.TINY, uppercase, isBold: false}).br;
          b.arrow().arrow().br;
          b.text('IMMEDIATELY TAKE 2 ACTIONS.', {size: Size.TINY, uppercase, isBold: false}).br;
        }),
      },
    });
  }

  private static PROJECT_CARD_TYPES = [CardType.ACTIVE, CardType.AUTOMATED, CardType.EVENT];

  /**
   * `payouts` counts the 2 M€ per card gains not taken yet.
   *
   * The player picks when to take one during the actions. `undefined` means the M€ was paid on play.
   */
  public data: {actionsRemaining: number, payouts?: number} = {actionsRemaining: 0};

  private static megacredits(player: IPlayer): number {
    return player.cardsInHand.filter((card) => HeadStart.PROJECT_CARD_TYPES.includes(card.type)).length * 2;
  }

  // The actions can't be skipped, so a player with nothing to do after the steel and M€ can't play this.
  // https://boardgamegeek.com/thread/2993276/article/41555074#41555074
  public override bespokeCanPlay(player: IPlayer, canAffordOptions: CanAffordOptions): boolean {
    // A project card in hand can always be sold, and the M€ only comes with those.
    if (HeadStart.megacredits(player) > 0) {
      return true;
    }
    const vitorIsDone = player.game.allAwardsFunded();
    if (player.pendingInitialActions.some((corp) => corp.name !== CardName.VITOR || !vitorIsDone)) {
      return true;
    }
    player.megaCredits -= canAffordOptions.cost;
    player.steel += 2;
    try {
      return player.getActions(true).options.length > 0;
    } finally {
      player.megaCredits += canAffordOptions.cost;
      player.steel -= 2;
    }
  }

  public override bespokePlay() {
    // Player.takeAction offers these before anything else, including the player's remaining preludes.
    this.data.actionsRemaining += 2;
    this.data.payouts = (this.data.payouts ?? 0) + 1;

    return undefined;
  }

  private static card(player: IPlayer): HeadStart | undefined {
    return player.tableau.get(CardName.HEAD_START) as HeadStart | undefined;
  }

  /** The number of Head Start actions `player` still has to take. */
  public static actionsRemaining(player: IPlayer): number {
    return HeadStart.card(player)?.data.actionsRemaining ?? 0;
  }

  /**
   * Uses up one of `player`'s remaining Head Start actions.
   *
   * The M€ not taken yet is paid after the last one.
   */
  public static useAction(player: IPlayer): void {
    const card = HeadStart.card(player);
    if (card !== undefined && card.data.actionsRemaining > 0) {
      card.data.actionsRemaining--;
      if (card.data.actionsRemaining === 0) {
        while ((card.data.payouts ?? 0) > 0) {
          card.pay(player);
        }
      }
    }
  }

  /** The option to take the 2 M€ per card now, before or between the actions. */
  public static payoutOption(player: IPlayer, onTaken: () => void): SelectOption | undefined {
    const card = HeadStart.card(player);
    const megacredits = HeadStart.megacredits(player);
    if (card === undefined || (card.data.payouts ?? 0) === 0 || megacredits === 0) {
      return undefined;
    }
    return new SelectOption(message('Gain ${0} M€ (2 per project card in hand)', (b) => b.number(megacredits)))
      .andThen(() => {
        card.pay(player);
        onTaken();
        return undefined;
      });
  }

  private pay(player: IPlayer): void {
    this.data.payouts = (this.data.payouts ?? 0) - 1;
    const megacredits = HeadStart.megacredits(player);
    if (megacredits > 0) {
      player.stock.add(Resource.MEGACREDITS, megacredits, {log: true});
    }
  }
}
