import {BaseMilestone} from './IMilestone';
import {IPlayer} from '../IPlayer';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {Tag} from '@/common/cards/Tag';

export class Planner extends BaseMilestone {
  public readonly automaDescription = 'All tracks ≥ 4 (except Venus)';
  constructor() {
    super(
      'Planner',
      'Have 16 cards in your hand',
      16);
  }
  public getScore(player: IPlayer): number {
    return player.cardsInHand.length;
  }

  /** Requires space 4 on every track except Venus (rulebook A, p.8; rulebook C, p.2). */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    return this.marsBotScore(marsBot) >= 4;
  }

  public marsBotScore(marsBot: IMarsBot): number {
    return Math.min(...marsBot.marsBotBoard.tracks
      .filter((track) => !track.definition.tags.includes(Tag.VENUS))
      .map((track) => track.position));
  }
}
