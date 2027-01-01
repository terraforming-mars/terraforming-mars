import {BaseMilestone} from '../IMilestone';
import {IPlayer} from '../../IPlayer';
import {Tag} from '../../../common/cards/Tag';
import {BoardName} from '../../../common/boards/BoardName';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotMilestoneAwardEval} from '@/server/automa/MarsBotMilestoneAwardEval';
export class Planetologist extends BaseMilestone {
  public readonly automaDescription = 'Two of Energy, Earth and Venus tracks ≥ 3';
  public readonly automaMapDescriptions = {
    [BoardName.TERRA_CIMMERIA]: 'Earth/Jovian + Venus tracks ≥ 5',
  };
  constructor() {
    super(
      'Planetologist',
      'Have 2 Earth tags, 2 Venus tags, and 2 Jovian tags',
      2,
    );
  }

  /** Counts the fewest tags the player has among Earth, Venus and Jovian, with wild tags filling gaps. */
  public getScore(player: IPlayer): number {
    const counts = [Tag.EARTH, Tag.VENUS, Tag.JOVIAN].map((tag) => player.tags.count(tag, 'raw'));
    const wildTags = player.tags.count(Tag.WILD, 'milestone');
    // Each wild tag goes to the tag type with the fewest tags.
    for (let i = 0; i < wildTags; i++) {
      const fewest = counts.indexOf(Math.min(...counts));
      counts[fewest]++;
    }
    return Math.min(...counts);
  }

  /**
   * MarsBot needs its Earth and Venus tracks to add up to 5 on Terra Cimmeria (rulebook C p.9).
   *
   * The Milestones & Awards expansion asks for space 3 on two of its Energy, Earth and Venus
   * tracks (rulebook C p.14).
   */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    const threshold = MarsBotMilestoneAwardEval.usesBoardGoals(marsBot, BoardName.TERRA_CIMMERIA) ? 5 : 2;
    return this.marsBotScore(marsBot) >= threshold;
  }

  public marsBotScore(marsBot: IMarsBot): number {
    if (MarsBotMilestoneAwardEval.usesBoardGoals(marsBot, BoardName.TERRA_CIMMERIA)) {
      return marsBot.marsBotBoard.trackPosition(Tag.EARTH) + marsBot.marsBotBoard.trackPosition(Tag.VENUS);
    }
    const positions = [Tag.POWER, Tag.EARTH, Tag.VENUS].map((tag) => marsBot.marsBotBoard.trackPosition(tag));
    return positions.filter((position) => position >= 3).length;
  }
}
