import {BaseMilestone} from '../IMilestone';
import {IPlayer} from '../../IPlayer';
import {Tag} from '@/common/cards/Tag';
import {BoardName} from '@/common/boards/BoardName';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotMilestoneAwardEval} from '@/server/automa/MarsBotMilestoneAwardEval';

export class Trader extends BaseMilestone {
  public readonly automaDescription = 'Bio, Earth and Venus tracks ≥ 2';
  public readonly automaMapDescriptions = {
    [BoardName.UTOPIA_PLANITIA]: 'Energy, Earth and Venus tracks ≥ 2',
    [BoardName.VASTITAS_BOREALIS_FAN]: 'Energy, Earth and Venus tracks ≥ 2',
  };
  constructor() {
    super(
      'Trader',
      'Have 3 different types of resources on cards',
      3);
  }

  public getScore(player: IPlayer): number {
    const nonStandardResources = new Set(player.getCardsWithResources().map((card) => card.resourceType));
    return nonStandardResources.size;
  }

  /**
   * MarsBot needs space 2 on its Energy, Earth and Venus tracks on Utopia Planitia (rulebook C p.10).
   *
   * The Vastitas Borealis fan map follows Utopia Planitia. The Milestones & Awards expansion swaps
   * Energy for Bio (rulebook C p.14).
   */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    return this.marsBotScore(marsBot) >= 2;
  }

  public marsBotScore(marsBot: IMarsBot): number {
    const usesEnergy = MarsBotMilestoneAwardEval.usesBoardGoals(marsBot, BoardName.UTOPIA_PLANITIA) ||
      MarsBotMilestoneAwardEval.usesBoardGoals(marsBot, BoardName.VASTITAS_BOREALIS_FAN);
    const firstTag = usesEnergy ? Tag.POWER : Tag.PLANT;
    return Math.min(...[firstTag, Tag.EARTH, Tag.VENUS].map((tag) => marsBot.marsBotBoard.trackPosition(tag)));
  }
}
