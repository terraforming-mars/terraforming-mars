import {expect} from 'chai';
import {EnergyBeam} from '@/server/cards/community/EnergyBeam';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('EnergyBeam', () => {
  let card: EnergyBeam;
  let player: TestPlayer;

  beforeEach(() => {
    card = new EnergyBeam();
    [/* game */, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(player.production.megacredits).to.eq(-1);
    expect(player.production.energy).to.eq(2);
    expect(player.production.heat).to.eq(2);
  });
});
