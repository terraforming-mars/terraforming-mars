import {IGlobalEvent} from './IGlobalEvent';
import {GlobalEvent} from './GlobalEvent';
import {GlobalEventName} from '../../../common/turmoil/globalEvents/GlobalEventName';
import {PartyName} from '../../../common/turmoil/PartyName';
import {IGame} from '../../IGame';
import {Turmoil} from '../Turmoil';
import {Tag} from '../../../common/cards/Tag';
import {IPlayer} from '../../IPlayer';
import {CardRenderer} from '../../cards/render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';

export class Revolution extends GlobalEvent implements IGlobalEvent {
  constructor() {
    super({
      name: GlobalEventName.REVOLUTION,
      description: 'Count Earth tags and ADD(!) influence. The player(s) with most (at least 1) loses 2 TR, and 2nd most (at least 1) loses 1 TR. SOLO: Lose 2 TR if the sum is 4 or more.',
      revealedDelegate: PartyName.UNITY,
      currentDelegate: PartyName.MARS,
      renderData: CardRenderer.builder((b) => {
        b.tag(Tag.EARTH, {size: Size.SMALL}).plus().influence().colon().br;
        b.text('1st:', {size: Size.SMALL}).tr(-2, {size: Size.TINY}).nbsp;
        b.text('2nd:', {size: Size.SMALL}).tr(-1, {size: Size.TINY});
      }),
    });
  }
  public override bespokeResolve(game: IGame) {
    const turmoil = Turmoil.getTurmoil(game);
    // Solo, or against MarsBot, which takes no part in the ranking (rulebook C, p.7).
    if (game.gameMode !== 'multiplayer') {
      if (this.getScore(game.playersInGenerationOrder[0], turmoil) >= 4 ) {
        game.playersInGenerationOrder[0].decreaseTerraformRating(2, {log: true});
      }
    } else {
      const players = game.playersInGenerationOrder.toSorted(
        (p1, p2) => this.getScore(p2, turmoil) - this.getScore(p1, turmoil),
      );

      // We have one rank 1 player
      if (this.getScore(players[0], turmoil) > this.getScore(players[1], turmoil)) {
        players[0].decreaseTerraformRating(2, {log: true});
        players.shift();

        if (players.length === 1 && this.getScore(players[0], turmoil) > 0) {
          players[0].decreaseTerraformRating(1, {log: true});
        } else if (players.length > 1) {
          // We have one rank 2 player
          if (this.getScore(players[0], turmoil) > this.getScore(players[1], turmoil)) {
            players[0].decreaseTerraformRating(1, {log: true});
            // We have at least two rank 2 players
          } else {
            const score = this.getScore(players[0], turmoil);
            while (players.length > 0 && this.getScore(players[0], turmoil) === score) {
              if (this.getScore(players[0], turmoil) > 0) {
                players[0].decreaseTerraformRating(1, {log: true});
              }
              players.shift();
            }
          }
        }
        // We have at least two rank 1 players
      } else {
        const score = this.getScore(players[0], turmoil);
        while (players.length > 0 && this.getScore(players[0], turmoil) === score) {
          if (this.getScore(players[0], turmoil) > 0) {
            players[0].decreaseTerraformRating(2, {log: true});
          }
          players.shift();
        }
      }
    }
  }
  public getScore(player: IPlayer, turmoil: Turmoil) {
    return player.tags.count(Tag.EARTH, 'raw') + turmoil.getInfluence(player);
  }
}
