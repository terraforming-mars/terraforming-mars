import {BaseMilestone} from '../IMilestone';
import {IPlayer} from '../../IPlayer';
import {Tag} from '@/common/cards/Tag';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {BoardName} from '../../../common/boards/BoardName';

export class Engineer extends BaseMilestone {
  public readonly automaDescription = 'Energy + Earth tracks ≥ 10';
  public readonly automaMapDescriptions = {
    [BoardName.VASTITAS_BOREALIS]: 'Earth/Jovian + Energy/City tracks ≥ 10',
  };
  constructor() {
    super(
      'Engineer',
      'Have a total of 10 energy and heat production',
      10);
  }

  public getScore(player: IPlayer): number {
    return player.production.energy + player.production.heat;
  }

  /** Rulebook C p.10 and p.13. */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    return this.marsBotScore(marsBot) >= 10;
  }

  public marsBotScore(marsBot: IMarsBot): number {
    return marsBot.marsBotBoard.trackPosition(Tag.POWER) + marsBot.marsBotBoard.trackPosition(Tag.EARTH);
  }
}
