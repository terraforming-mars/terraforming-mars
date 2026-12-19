import {Tag} from '@/common/cards/Tag';
import {CardName} from '@/common/cards/CardName';
import {CardResource} from '@/common/CardResource';
import {TRSource} from '@/common/cards/TRSource';
import {Size} from '@/common/cards/render/Size';
import {MAXIMUM_HABITAT_RATE, MAXIMUM_LOGISTIC_RATE, MAXIMUM_MINING_RATE} from '@/common/constants';
import {IPlayer} from '@/server/IPlayer';
import {IActionCard} from '@/server/cards/ICard';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';
import {PlaceOceanTile} from '@/server/deferredActions/PlaceOceanTile';
import {MoonExpansion} from '@/server/moon/MoonExpansion';

/** A global parameter Tempest Inc can raise. */
type Raise = {
  title: string,
  tr: TRSource,
  canRaise: (player: IPlayer) => boolean,
  raise: (player: IPlayer) => void,
};

const RAISES: ReadonlyArray<Raise> = [
  {
    title: 'Increase temperature',
    tr: {temperature: 1},
    canRaise: (player) => player.game.getTemperature() < player.game.max.temperature,
    raise: (player) => player.game.increaseTemperature(player, 1),
  },
  {
    title: 'Increase oxygen level',
    tr: {oxygen: 1},
    canRaise: (player) => player.game.getOxygenLevel() < player.game.max.oxygen,
    raise: (player) => player.game.increaseOxygenLevel(player, 1),
  },
  {
    title: 'Place an ocean',
    tr: {oceans: 1},
    canRaise: (player) => player.game.canAddOcean(),
    raise: (player) => player.game.defer(new PlaceOceanTile(player)),
  },
  {
    title: 'Increase Venus scale',
    tr: {venus: 1},
    canRaise: (player) => player.game.gameOptions.expansions.venus && player.game.getVenusScaleLevel() < player.game.max.venus,
    raise: (player) => player.game.increaseVenusScaleLevel(player, 1),
  },
  {
    title: 'Increase the Moon habitat rate',
    tr: {moonHabitat: 1},
    canRaise: (player) => player.game.gameOptions.expansions.moon && MoonExpansion.moonData(player.game).habitatRate < MAXIMUM_HABITAT_RATE,
    raise: (player) => MoonExpansion.raiseHabitatRate(player),
  },
  {
    title: 'Increase the Moon mining rate',
    tr: {moonMining: 1},
    canRaise: (player) => player.game.gameOptions.expansions.moon && MoonExpansion.moonData(player.game).miningRate < MAXIMUM_MINING_RATE,
    raise: (player) => MoonExpansion.raiseMiningRate(player),
  },
  {
    title: 'Increase the Moon logistics rate',
    tr: {moonLogistic: 1},
    canRaise: (player) => player.game.gameOptions.expansions.moon && MoonExpansion.moonData(player.game).logisticRate < MAXIMUM_LOGISTIC_RATE,
    raise: (player) => MoonExpansion.raiseLogisticRate(player),
  },
];

export class TempestInc extends CorporationCard implements ICorporationCard, IActionCard {
  constructor() {
    super({
      name: CardName.TEMPEST_INC,
      tags: [Tag.SCIENCE],
      startingMegaCredits: 28,
      resourceType: CardResource.FLOATER,

      firstAction: {
        text: 'Raise oxygen 2 steps',
        global: {oxygen: 2},
      },

      metadata: {
        cardNumber: 'R54',
        description: 'You start with 28 M€. As your first action, raise oxygen 2 steps.',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(28).oxygen(2, {size: Size.SMALL});
          b.corpBox('action', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.action(undefined, (eb) => {
              eb.empty().startAction.resource(CardResource.FLOATER).or();
            });
            ce.vSpace(Size.SMALL);
            ce.action('Add 1 floater to this card, OR remove 1 floater from this card to raise any global parameter 1 step.', (eb) => {
              eb.resource(CardResource.FLOATER).startAction.temperature(1, {size: Size.SMALL}).slash().oxygen(1, {size: Size.SMALL}).slash().oceans(1, {size: Size.SMALL});
            });
          });
        }),
      },
    });
  }

  private availableRaises(player: IPlayer): Array<Raise> {
    return RAISES.filter((r) => r.canRaise(player) && player.canAfford({cost: 0, tr: r.tr}));
  }

  public canAct(): boolean {
    return true;
  }

  public action(player: IPlayer) {
    const raises = this.resourceCount > 0 ? this.availableRaises(player) : [];
    if (raises.length === 0) {
      player.addResourceTo(this, {qty: 1, log: true});
      return undefined;
    }
    const spendResource = new OrOptions(
      ...raises.map((r) => new SelectOption(r.title).andThen(() => {
        player.removeResourceFrom(this, 1);
        r.raise(player);
        return undefined;
      })))
      .setTitle('Remove 1 floater to raise a global parameter 1 step');
    const addResource = new SelectOption('Add 1 floater to this card', 'Add floater').andThen(() => {
      player.addResourceTo(this, {qty: 1, log: true});
      return undefined;
    });
    return new OrOptions(spendResource, addResource);
  }
}
