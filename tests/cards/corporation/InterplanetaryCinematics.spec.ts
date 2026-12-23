import {expect} from 'chai';
import {Bushes} from '../../../src/server/cards/base/Bushes';
import {Virus} from '../../../src/server/cards/base/Virus';
import {InterplanetaryCinematics} from '../../../src/server/cards/corporation/InterplanetaryCinematics';
import {IGame} from '../../../src/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('InterplanetaryCinematics', () => {
  let card: InterplanetaryCinematics;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new InterplanetaryCinematics();
    [game, player] = testGame(2);
  });

  it('Should play', () => {
    card.play(player);
    expect(player.steel).to.eq(20);
  });

  it('Has onCardPlayed', () => {
    player.playedCards.push(card);
    player.playCard(new Bushes());
    runAllActions(game);
    expect(player.megaCredits).to.eq(0);
    player.playCard(new Virus());
    runAllActions(game);
    expect(player.megaCredits).to.eq(2);
  });
});
