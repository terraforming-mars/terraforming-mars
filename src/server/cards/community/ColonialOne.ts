import {Tag} from '@/common/cards/Tag';
import {CardName} from '@/common/cards/CardName';
import {CardResource} from '@/common/CardResource';
import {Size} from '@/common/cards/render/Size';
import {MAX_COLONY_TRACK_POSITION} from '@/common/constants';
import {IPlayer} from '@/server/IPlayer';
import {IActionCard} from '@/server/cards/ICard';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectColony} from '@/server/inputs/SelectColony';
import {ColoniesHandler} from '@/server/colonies/ColoniesHandler';
import {LogHelper} from '@/server/LogHelper';

export class ColonialOne extends CorporationCard implements ICorporationCard, IActionCard {
  constructor() {
    super({
      name: CardName.COLONIAL_ONE,
      tags: [Tag.SPACE, Tag.SPACE],
      startingMegaCredits: 35,
      resourceType: CardResource.FIGHTER,

      behavior: {
        colonies: {addTradeFleet: 1},
        addResources: 3,
      },

      metadata: {
        cardNumber: 'R42',
        description: 'You start with 35 M€ and 1 extra trade fleet. Add 3 fighter resources to this card.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(35).tradeFleet().resource(CardResource.FIGHTER, 3);
          b.corpBox('action', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.action(undefined, (eb) => {
              eb.empty().startAction.text('+/-', {size: Size.LARGE}).colonies(1, {size: Size.SMALL}).text(' TRACK', {size: Size.SMALL});
            });
            ce.action('Increase or decrease any colony tile track 1 step, or spend 1 fighter resource on this card to trade for free.', (eb) => {
              eb.or(Size.MEDIUM).nbsp.resource(CardResource.FIGHTER).startAction.trade();
            });
          });
        }),
      },
    });
  }

  private increasableColonies(player: IPlayer) {
    return player.game.colonies.filter((colony) => colony.isActive && colony.trackPosition < MAX_COLONY_TRACK_POSITION);
  }

  private decreasableColonies(player: IPlayer) {
    return player.game.colonies.filter((colony) => colony.isActive && colony.trackPosition > colony.colonies.length);
  }

  private canTradeForFree(player: IPlayer) {
    return this.resourceCount > 0 && player.colonies.canTrade() && ColoniesHandler.tradeableColonies(player.game).length > 0;
  }

  public canAct(player: IPlayer): boolean {
    return this.increasableColonies(player).length > 0 ||
      this.decreasableColonies(player).length > 0 ||
      this.canTradeForFree(player);
  }

  public action(player: IPlayer) {
    const orOptions = new OrOptions();
    const increasable = this.increasableColonies(player);
    if (increasable.length > 0) {
      orOptions.options.push(new SelectColony('Select a colony tile track to increase', 'Increase', increasable)
        .andThen((colony) => {
          colony.increaseTrack();
          LogHelper.logColonyTrackIncrease(player, colony, 1);
          return undefined;
        }));
    }
    const decreasable = this.decreasableColonies(player);
    if (decreasable.length > 0) {
      orOptions.options.push(new SelectColony('Select a colony tile track to decrease', 'Decrease', decreasable)
        .andThen((colony) => {
          colony.decreaseTrack();
          LogHelper.logColonyTrackDecrease(player, colony);
          return undefined;
        }));
    }
    if (this.canTradeForFree(player)) {
      orOptions.options.push(new SelectColony('Spend 1 fighter to trade for free', 'Trade', ColoniesHandler.tradeableColonies(player.game))
        .andThen((colony) => {
          player.removeResourceFrom(this, 1);
          player.game.log('${0} spent 1 fighter to trade with ${1}', (b) => b.player(player).colony(colony));
          colony.trade(player);
          return undefined;
        }));
    }
    if (orOptions.options.length === 1) {
      return orOptions.options[0];
    }
    return orOptions;
  }
}
