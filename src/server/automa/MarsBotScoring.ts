import {IGame} from '@/server/IGame';
import {getAutomaMaxGeneration} from '@/common/automa/AutomaTypes';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {CardName} from '@/common/cards/CardName';
import {VictoryPointsBreakdown} from '@/common/game/VictoryPointsBreakdown';
import {Board} from '@/server/boards/Board';
import {VictoryPointsBreakdownBuilder} from '@/server/game/VictoryPointsBreakdownBuilder';

/** The calculation of MarsBot's final score, with its automa-specific rules. */
export class MarsBotScoring {
  constructor(
    private readonly marsBot: IMarsBot,
  ) {}

  /** Calculates MarsBot's VP, with what only MarsBot scores listed next to the cards. */
  public calculate(): VictoryPointsBreakdown {
    const builder = new VictoryPointsBreakdownBuilder();
    const board = this.marsBot.game.board;
    const cities = board.getCities(this.marsBot.player);

    builder.setVictoryPoints('terraformRating', this.marsBot.player.terraformRating);
    this.scoreMilestones(builder);
    this.scoreAwards(builder);
    builder.setVictoryPoints('greenery', board.getGreeneries(this.marsBot.player).length);
    for (const city of cities) {
      builder.setVictoryPoints('city', board.getAdjacentSpaces(city).filter(Board.isGreenerySpace).length);
    }

    const others: ReadonlyArray<[name: string, vp: number]> = [
      ['Neural Instance', this.neuralInstanceVP()],
      ['MC to VP', this.megacreditsVP()],
      [CardName.VERMIN, this.marsBot.game.verminInEffect ? -cities.length : 0],
      ['Turmoil Points', this.turmoilVP()],
      ['Corporation', this.marsBot.corpVictoryPoints()],
    ];
    for (const [name, vp] of others) {
      if (vp !== 0) {
        builder.setVictoryPoints('victoryPoints', vp, name);
      }
    }
    return builder.build();
  }

  private scoreMilestones(builder: VictoryPointsBreakdownBuilder): void {
    for (const claimed of this.marsBot.game.claimedMilestones) {
      if (claimed.player === this.marsBot.player) {
        builder.setVictoryPoints('milestones', 5, 'Claimed ${0} milestone', [claimed.milestone.name]);
      }
    }
  }

  /** Scores 5 VP for each funded award where MarsBot ties or beats the player. */
  private scoreAwards(builder: VictoryPointsBreakdownBuilder): void {
    for (const {award, player} of this.marsBot.game.fundedAwards) {
      if (this.marsBot.awardValue(award) >= award.getScore(this.marsBot.humanPlayer)) {
        builder.setVictoryPoints('awards', 5, '${0} place for ${1} award (funded by ${2})', ['1st', award.name, player.name]);
      }
    }
  }

  /** 1 VP for each space next to the Neural Instance that the human doesn't occupy, empty or MarsBot's. */
  private neuralInstanceVP(): number {
    if (this.marsBot.neuralInstanceSpace === undefined) {
      return 0;
    }
    const adjacent = this.marsBot.game.board.getAdjacentSpaces(this.marsBot.neuralInstanceSpace);
    return adjacent.filter((space) => space.player !== this.marsBot.humanPlayer).length;
  }

  private megacreditsVP(): number {
    const mcPerVP = MarsBotScoring.currentMcPerVP(this.marsBot.game);
    return mcPerVP === undefined ? 0 : Math.floor(this.marsBot.megacredits / mcPerVP);
  }

  /** 1 VP for each Party Leader or Chairman position MarsBot holds (rulebook C, p.7). */
  private turmoilVP(): number {
    return this.marsBot.game.turmoil?.getVictoryPoints(this.marsBot.player) ?? 0;
  }

  private static buildMcToVpTable(maxGen: number): ReadonlyArray<{maxGeneration: number, mcPerVP: number}> {
    const table: Array<{maxGeneration: number, mcPerVP: number}> = [];
    for (let mcPerVP = 8; mcPerVP >= 1; mcPerVP--) {
      table.push({maxGeneration: maxGen - mcPerVP, mcPerVP});
    }
    return table;
  }

  /** M€ per VP for the generation the game is in, or undefined once the generation limit is reached. */
  public static currentMcPerVP(game: IGame): number | undefined {
    const table = MarsBotScoring.buildMcToVpTable(getAutomaMaxGeneration(game.gameOptions.expansions.prelude));
    const entry = table.find((e) => game.generation <= e.maxGeneration);
    return entry?.mcPerVP;
  }
}
