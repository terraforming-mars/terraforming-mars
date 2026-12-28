import {IProjectCard} from '../IProjectCard';
import {CardType} from '../../../common/cards/CardType';
import {IPlayer} from '../../IPlayer';
import {CardName} from '../../../common/cards/CardName';
import {Resource} from '../../../common/Resource';
import {CardResource} from '../../../common/CardResource';
import {RemoveResourcesFromCard} from '../../deferredActions/RemoveResourcesFromCard';
import {StealResources} from '../../deferredActions/StealResources';
import {Card} from '../Card';
import {CardRenderer} from '../render/CardRenderer';
import {all, uppercase} from '../Options';

const HELP_TEXT = `
Air Raid requires removing 1 floater and stealing exactly 5 M€ from one opponent. These are treated as a package deal, so Air Raid cannot be played unless an opponent has at least 5 M€. If no opponent has 5 M€, the card is unavailable even if you have a floater.
` as const;

export class AirRaid extends Card implements IProjectCard {
  constructor() {
    super({
      cost: 0,
      name: CardName.AIR_RAID,
      type: CardType.EVENT,

      metadata: {
        cardNumber: 'C02',
        description: 'Requires that you lose 1 floater. Steal 5 M€ from any player.',
        renderData: CardRenderer.builder((b) => {
          b.minus().resource(CardResource.FLOATER);
          b.text('steal', {uppercase}).megacredits(5, {all});
        }),
        helpText: HELP_TEXT,
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer): boolean {
    if (player.getResourceCount(CardResource.FLOATER) === 0) {
      return false;
    }
    if (player.game.gameMode === 'solo') {
      return true;
    }
    return StealResources.getCandidates(player, Resource.MEGACREDITS, 5, true).length > 0;
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new StealResources(player, Resource.MEGACREDITS, 5, undefined, true));
    player.game.defer(new RemoveResourcesFromCard(player, CardResource.FLOATER, 1, {source: 'self', blockable: false}));
    return undefined;
  }
}
