import {CardName} from '@/common/cards/CardName';
import {Size} from '@/common/cards/render/Size';
import {IPlayer} from '@/server/IPlayer';
import {IActionCard} from '@/server/cards/ICard';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {SendDelegateToArea} from '@/server/deferredActions/SendDelegateToArea';
import {Turmoil} from '@/server/turmoil/Turmoil';

export class MarsCoalition extends CorporationCard implements ICorporationCard, IActionCard {
  constructor() {
    super({
      name: CardName.MARS_COALITION,
      startingMegaCredits: 40,

      metadata: {
        cardNumber: 'R53',
        description: 'You start with 40 M€.',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(40);
          b.corpBox('action', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.effect('You may use the dominant party’s ruling policy IF IT IS DIFFERENT from the current ruling party.', (eb) => {
              eb.startEffect.plate('Dominant party');
            });
            ce.vSpace(Size.SMALL);
            ce.action('Place a delegate.', (eb) => {
              eb.empty().startAction.delegates(1);
            });
          });
        }),
      },
    });
  }

  /** The id of the dominant party's policy in use, so it can be ended when the policy changes. */
  public data: string | undefined = undefined;

  public override bespokePlay(player: IPlayer) {
    Turmoil.getTurmoil(player.game).updateMarsCoalitionPolicy(player.game);
    return undefined;
  }

  public canAct(player: IPlayer): boolean {
    return Turmoil.getTurmoil(player.game).delegateReserve.has(player);
  }

  public action(player: IPlayer) {
    player.game.defer(new SendDelegateToArea(player));
    return undefined;
  }
}
