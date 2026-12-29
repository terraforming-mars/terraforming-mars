import {IMilestone} from '@/server/milestones/IMilestone';
import {IPlayer} from '@/server/IPlayer';
import {IAward} from '@/server/awards/IAward';
import {Resource} from '@/common/Resource';
import {BoardName} from '@/common/boards/BoardName';
import {marsBotMapSet} from '@/common/automa/marsBotMapSet';
import {IMarsBot} from '@/server/automa/IMarsBot';

/** MarsBot's choice of the milestones it claims and the awards it funds. */
export class MarsBotMilestoneAwardEval {
  constructor(private readonly marsBot: IMarsBot) {}

  /**
   * Whether MarsBot follows `boardName`'s own milestone and award rules.
   *
   * That holds on `boardName` unless the game plays the Milestones & Awards expansion, whose rules
   * are written against the Tharsis board whatever map the game is played on. Random milestones
   * and awards keep the map's rules.
   */
  public static usesBoardGoals(marsBot: IMarsBot, boardName: BoardName): boolean {
    return marsBotMapSet(marsBot.game.gameOptions) === boardName;
  }

  /**
   * Whether MarsBot meets `milestone`.
   *
   * The milestone's own MarsBot rule decides when it has one (`marsBotCanClaim`). Otherwise the
   * milestone runs against MarsBot's player, whose tag counts and production come from its tracks.
   */
  public canClaimMilestone(milestone: IMilestone): boolean {
    return milestone.marsBotCanClaim?.(this.marsBot) ?? milestone.canClaim(this.marsBot.player);
  }

  /**
   * Counts the steps `player` is from meeting `milestone`, for MarsBot's "closest to meeting the
   * criteria" tiebreaker.
   *
   * A milestone that can't be counted is 0 steps away when the player meets it and infinitely far
   * otherwise.
   */
  public static stepsToMeetMilestone(milestone: IMilestone, player: IPlayer): number {
    if (milestone.stepsToMeet !== undefined) {
      return milestone.stepsToMeet(player);
    }
    return milestone.canClaim(player) ? 0 : Infinity;
  }

  /**
   * The player's score in `award` as MarsBot compares it with its own.
   *
   * For Thermalist and Miner MarsBot considers the player's resources plus their production (rulebook A, p.8).
   */
  public static humanAwardScore(award: IAward, player: IPlayer): number {
    switch (award.name) {
    case 'Thermalist':
      // Heat resources + energy resources (they become heat) + heat production. Energy
      // production doesn't count; designer ruling, BGG thread 3350125 (TDaver).
      return player.heat + player.energy + player.production.get(Resource.HEAT);
    case 'Miner':
      return player.steel + player.titanium + player.production.get(Resource.STEEL) + player.production.get(Resource.TITANIUM);
    default:
      return award.getScore(player);
    }
  }

  /** Claims the best milestone MarsBot meets. False when it meets none. */
  public maybeClaimMilestone(): boolean {
    const best = this.selectMilestone(this.getClaimableMilestones());
    if (best === undefined) {
      return false;
    }

    this.claim(best);
    return true;
  }

  /** Claims `milestone` for MarsBot, which pays only Briber's own 12 M€. */
  public claim(milestone: IMilestone): void {
    const marsBot = this.marsBot;
    marsBot.game.claimMilestone(marsBot.player, milestone);

    if (milestone.name === 'Briber') {
      marsBot.loseMc(12);
      marsBot.game.log('${0} loses 12:r:mc: (${1})', (b) => b.player(marsBot.player).milestone(milestone));
    }
  }

  /**
   * Picks the milestone MarsBot claims out of `claimable`, by the tiebreakers in rulebook A, page 8.
   *
   * A milestone the player also meets comes first, then the one the player is fewest steps from, then
   * the leftmost.
   */
  public selectMilestone(claimable: ReadonlyArray<IMilestone>): IMilestone | undefined {
    // For "leftmost", Hoverlord counts as last in the list (rulebook C, Venus Next).
    const leftToRight = claimable.toSorted((a, b) => {
      if (a.name === 'Hoverlord') {
        return 1;
      }
      if (b.name === 'Hoverlord') {
        return -1;
      }
      return 0;
    });

    const humanQualifiedMilestone = leftToRight.find((milestone) => milestone.canClaim(this.marsBot.humanPlayer));
    if (humanQualifiedMilestone !== undefined) {
      return humanQualifiedMilestone;
    }

    let best: IMilestone | undefined;
    let bestSteps = Infinity;
    for (const milestone of leftToRight) {
      const steps = MarsBotMilestoneAwardEval.stepsToMeetMilestone(milestone, this.marsBot.humanPlayer);
      if (best === undefined || steps < bestSteps) {
        bestSteps = steps;
        best = milestone;
      }
    }
    return best;
  }

  /** The unclaimed milestones MarsBot meets. */
  public getClaimableMilestones(): ReadonlyArray<IMilestone> {
    const game = this.marsBot.game;
    if (game.allMilestonesClaimed()) {
      return [];
    }
    return game.milestones.filter((milestone) => !game.milestoneClaimed(milestone) && this.canClaimMilestone(milestone));
  }

  /** Funds the unfunded award MarsBot leads the player by the most. False when it leads none. */
  public maybeFundAward(): boolean {
    const marsBot = this.marsBot;
    const game = marsBot.game;
    if (game.allAwardsFunded()) {
      return false;
    }

    const unfunded = game.awards.filter((award) => !game.hasBeenFunded(award));
    let bestAward: IAward | undefined;
    let bestMargin = -Infinity;

    for (const award of unfunded) {
      const margin = marsBot.awardValue(award) - MarsBotMilestoneAwardEval.humanAwardScore(award, marsBot.humanPlayer);
      if (margin > bestMargin || (margin === bestMargin && bestAward?.name === 'Venuphile')) {
        bestMargin = margin;
        bestAward = award;
      }
    }

    if (bestAward === undefined || bestMargin <= 0) {
      return false;
    }

    game.fundAward(marsBot.player, bestAward);
    return true;
  }
}
