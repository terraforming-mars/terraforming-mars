import {expect} from 'chai';
import {SolarBatteries} from '@/server/cards/community/SolarBatteries';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('SolarBatteries', () => {
  let card: SolarBatteries;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new SolarBatteries();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(game.getTemperature()).to.eq(-28);
    expect(player.production.energy).to.eq(1);
    expect(player.megaCredits).to.eq(7);
    expect(player.terraformRating).to.eq(15);
  });
});
