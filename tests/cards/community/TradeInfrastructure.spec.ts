import {expect} from 'chai';
import {TradeInfrastructure} from '@/server/cards/community/TradeInfrastructure';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('TradeInfrastructure', () => {
  let card: TradeInfrastructure;
  let player: TestPlayer;

  beforeEach(() => {
    card = new TradeInfrastructure();
    [/* game */, player] = testGame(1, {expansions: {colonies: true}});
  });

  it('play', () => {
    expect(player.colonies.getFleetSize()).to.eq(1);
    card.play(player);

    expect(player.production.energy).to.eq(1);
    expect(player.energy).to.eq(3);
    expect(player.colonies.getFleetSize()).to.eq(2);
  });
});
