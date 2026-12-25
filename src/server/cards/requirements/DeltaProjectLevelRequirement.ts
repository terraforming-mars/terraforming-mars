import {IPlayer} from '../../IPlayer';
import {RequirementType} from '../../../common/cards/RequirementType';
import {InequalityRequirement} from './InequalityRequirement';

/**
 * Evaluates whether this player has reached a specific level in the Delta track.
 */
export class DeltaProjectLevelRequirement extends InequalityRequirement {
  public readonly type = RequirementType.DELTA_PROJECT_LEVEL;

  public getScore(player: IPlayer): number {
    return player.deltaProjectData?.position ?? 0;
  }
}

