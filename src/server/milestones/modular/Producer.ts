import {BaseMilestone} from '../IMilestone';
import {IPlayer} from '../../IPlayer';
import {sum} from '../../../common/utils/utils';
import {Units} from '../../../common/Units';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {Tag} from '../../../common/cards/Tag';

export class Producer extends BaseMilestone {
  public readonly automaDescription = 'Three highest tracks combined ≥ 16 (except Venus)';
  constructor() {
    super(
      'Producer',
      'Have a combined total production of at least 16',
      16);
  }

  public getScore(player: IPlayer): number {
    return sum(Units.values(player.production.asUnits()));
  }

  /** MarsBot needs its top three tracks other than Venus at 16 or more (rulebook C p.14). */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    return this.marsBotScore(marsBot) >= 16;
  }

  public marsBotScore(marsBot: IMarsBot): number {
    const [first, second, third] = marsBot.marsBotBoard.tracks
      .filter((track) => !track.definition.tags.includes(Tag.VENUS))
      .map((track) => track.position)
      .sort((a, b) => b - a);
    return first + second + third;
  }
}
