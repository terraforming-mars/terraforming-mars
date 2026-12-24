import {expect} from 'chai';
import {BotanicalHarvest} from '@/server/cards/community/BotanicalHarvest';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('BotanicalHarvest', () => {
  let card: BotanicalHarvest;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new BotanicalHarvest();
    [game, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(game.getOxygenLevel()).to.eq(1);
    expect(player.production.plants).to.eq(1);
    expect(player.plants).to.eq(5);
    expect(player.terraformRating).to.eq(15);
  });
});
