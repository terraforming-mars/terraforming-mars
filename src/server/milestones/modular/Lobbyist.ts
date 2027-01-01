import {BaseMilestone} from '../IMilestone';
import {IPlayer} from '../../IPlayer';
import {Turmoil} from '../../turmoil/Turmoil';
import {IMarsBot} from '@/server/automa/IMarsBot';

export class Lobbyist extends BaseMilestone {
  public readonly automaDescription = 'Chairman and 2+ Party Leaders';
  constructor() {
    super(
      'Lobbyist',
      'Having all 7 delegates in parties (Party Leaders and Chairman also count)',
      7);
  }
  public getScore(player: IPlayer): number {
    const game = player.game;
    // As a curated milestone (e.g. on Amazonis Planitia) this can be scored in games without
    // Turmoil, where there are no delegates to place.
    if (game.turmoil === undefined) {
      return 0;
    }
    const turmoil = Turmoil.getTurmoil(game);

    return 7 - turmoil.delegateReserve.get(player);
    // if (turmoil.chairman === player) {
    //   delegateCount++;
    // }
  }

  /** MarsBot needs the Chairman and at least 2 Party Leaders (rulebook C p.13). */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    return this.marsBotScore(marsBot) >= 3;
  }

  /** Counts the Chairman and up to 2 Party Leaders. */
  public marsBotScore(marsBot: IMarsBot): number {
    const turmoil = marsBot.game.turmoil;
    if (turmoil === undefined) {
      return 0;
    }
    const partyLeaders = turmoil.parties.filter((party) => party.partyLeader === marsBot.player).length;
    return (turmoil.chairman === marsBot.player ? 1 : 0) + Math.min(partyLeaders, 2);
  }
}
