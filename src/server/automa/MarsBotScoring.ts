import {IGame} from '@/server/IGame';
import {Difficulty, getAutomaMaxGeneration} from '@/common/automa/AutomaTypes';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotTags} from '@/server/automa/MarsBotTags';
import {VictoryPointsBreakdownBuilder} from '@/server/game/VictoryPointsBreakdownBuilder';

/** The part of MarsBot's score that has its own rules. `calculateVictoryPoints` scores the rest. */
export class MarsBotScoring {
  constructor(
    private readonly marsBot: IMarsBot,
  ) {}

  /** Adds MarsBot's awards to `builder`, and what only MarsBot scores, listed next to the cards. */
  public score(builder: VictoryPointsBreakdownBuilder): void {
    this.scoreAwards(builder);

    const others: ReadonlyArray<[name: string, vp: number]> = [
      ['Neural Instance', this.neuralInstanceVP()],
      ['M€ to VP', this.megacreditsVP()],
      ['Card VP (hard mode)', this.cardVP()],
      ['Corporation', this.marsBot.corpVictoryPoints()],
    ];
    for (const [name, vp] of others) {
      if (vp !== 0) {
        builder.setVictoryPoints('victoryPoints', vp, name);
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

  /** On Hard and Brutal, scores 1 VP for each played project card with a VP icon that isn't negative. */
  private cardVP(): number {
    if (this.marsBot.difficulty < Difficulty.HARD) {
      return 0;
    }
    // A conditional or per-resource icon counts too (BGG 3386410)
    return this.marsBot.playedProjectCards.filter((card) => {
      const vp = MarsBotTags.printedVictoryPoints(card);
      return vp !== undefined && vp >= 0;
    }).length;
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
