import {CardType} from '@/common/cards/CardType';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {MarsBotCorp} from '@/server/automa/MarsBotCorp';
import {MarsBotCorpTrackCubes} from '@/server/automa/MarsBotCorpTrackCubes';
import type {MarsBot} from '@/server/automa/MarsBot';

/** Sets up MarsBot's corporation, and resolves the cubes MarsBot's track markers reach. */
export class MarsBotCorpResolver {
  private constructor() {}

  /** Sets up `corp` for `marsBot`: runs its setup box, then resolves its starting tags. */
  public static setupCorp(corp: MarsBotCorp, marsBot: MarsBot): void {
    // The Setup box resolves before the starting tags (rulebook B, p.1)
    corp.setup?.(marsBot);

    // Starting tags resolve as if they were shown on a revealed card (rulebook B, setup step 4).
    // The corp's ongoing effect is already active, so it sees them (Ecotec: "including the starting tag").
    for (const tag of corp.tags) {
      const trackIndex = marsBot.marsBotBoard.tagToTrack[tag];
      if (trackIndex !== undefined) {
        marsBot.advanceTrack(trackIndex);
      }
      corp.onTagResolved?.(marsBot, tag);
    }

    if (corp.tags.length > 0) {
      // The starting tags stand in for the tags of a project card, so effects that trigger on a
      // card's tags (Arclight, Pharmacy Union, Saturn Systems) fire for them too.
      const tagsCard = {name: corp.name, type: CardType.CORPORATION, tags: corp.tags} as Partial<IProjectCard> as IProjectCard;
      corp.onProjectCardResolved?.(marsBot, tagsCard);
      // FAQ: the player's cards see the starting tags too, e.g. Saturn Systems for a Jovian one.
      marsBot.turnResolver.notifyPlayerCards(tagsCard);
    }
  }

  /**
   * Fires the corp's cube at `position` on track `trackIndex`, if one is there, once MarsBot's track has advanced to it.
   *
   * Returns true when the cube replaced the icon printed on that space, so the caller leaves the icon unresolved.
   */
  public static onTrackAdvanced(marsBot: MarsBot, trackIndex: number, position: number): boolean {
    const corp = marsBot.corp;
    if (corp === undefined) {
      return false;
    }
    const cubes = MarsBotCorpTrackCubes.onBoard(corp, marsBot.marsBotBoard);
    const cube = cubes.find((c) => c.trackIndex === trackIndex && c.position === position);
    if (cube === undefined) {
      return false;
    }
    const key = MarsBotCorpTrackCubes.key(trackIndex, position);
    const firstVisit = !marsBot.triggeredCubePositions.has(key);
    marsBot.triggeredCubePositions.add(key);
    if (!firstVisit && corp.trackCubesTriggerEveryAdvance !== true) {
      return false;
    }
    return corp.onTrackCubeTrigger?.(marsBot, trackIndex, position, cube.cubeType) === true;
  }
}
