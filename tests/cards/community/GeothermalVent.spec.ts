import {expect} from 'chai';
import {GeothermalVent} from '@/server/cards/community/GeothermalVent';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('GeothermalVent', () => {
  let card: GeothermalVent;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new GeothermalVent();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(game.getTemperature()).to.eq(-26);
    expect(player.production.heat).to.eq(2);
    expect(player.terraformRating).to.eq(16);
  });
});
