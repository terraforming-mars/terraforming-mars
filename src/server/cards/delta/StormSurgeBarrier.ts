import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {Board} from '@/server/boards/Board';
import {Space} from '@/server/boards/Space';
import {Card} from '@/server/cards/Card';
import {IActionCard} from '@/server/cards/ICard';
import {nextTo} from '@/server/cards/Options';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {DeltaProjectExpansion} from '@/server/delta/DeltaProjectExpansion';
import {IPlayer} from '@/server/IPlayer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';

export class StormSurgeBarrier extends Card implements IActionCard {
  constructor() {
    super({
      name: CardName.STORM_SURGE_BARRIER,
      type: CardType.ACTIVE,
      cost: 12,
      tags: [Tag.POWER, Tag.BUILDING],
      requirements: [{cities: 1, nextTo}, {oceans: 1}],
      metadata: {
        cardNumber: 'DP02',
        description: 'Requires you to have a city tile adjacent to an ocean tile.',
        renderData: CardRenderer.builder((b) => {
          b.action(undefined, (ab) => {
            ab.empty().startAction.emptyTile().oceans(1).colon().text('X').energy(1).or();
          }).br;
          b.action('Gain 1 energy for each of your tiles adjacent to an ocean tile, OR spend 1 energy to advance one step on the Delta Project track.', (ab) => {
            ab.energy(1).startAction.plate('Delta track');
          });
        }),
      },
    });
  }

  private coastalTiles(player: IPlayer): Array<Space> {
    const board = player.game.board;
    const ownedByPlayer = Board.ownedBy(player);
    return board.spaces.filter((space) => Board.hasRealTile(space) && ownedByPlayer(space) &&
      board.getAdjacentSpaces(space).some(Board.isOceanSpace));
  }

  public override bespokeCanPlay(player: IPlayer): boolean {
    return this.coastalTiles(player).some(Board.isCitySpace);
  }

  public canAct(): boolean {
    return true;
  }

  public action(player: IPlayer) {
    const gainEnergy = new SelectOption('Gain 1 energy for each of your tiles adjacent to an ocean tile', 'Gain energy')
      .andThen(() => {
        const energy = this.coastalTiles(player).length;
        if (energy === 0) {
          player.game.log('${0} gained 0:r:energy: from ${1}', (b) => b.player(player).card(this));
        }
        player.stock.add(Resource.ENERGY, energy, {log: true, from: {card: this}});
        return undefined;
      });
    const options = new OrOptions(gainEnergy);
    if (DeltaProjectExpansion.canAdvance(player, 1)) {
      options.options.push(new SelectOption('Spend 1 energy to advance one step on the Delta Project track', 'Advance')
        .andThen(() => {
          DeltaProjectExpansion.advance(player, 1);
          return undefined;
        }));
    }
    return options.reduce();
  }
}
