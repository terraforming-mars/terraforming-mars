import {expect} from 'chai';
import {WildlifeSponsors} from '@/server/cards/community/WildlifeSponsors';
import {IGame} from '@/server/IGame';
import {Birds} from '@/server/cards/base/Birds';
import {LargeConvoy} from '@/server/cards/base/LargeConvoy';
import {Algae} from '@/server/cards/base/Algae';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('WildlifeSponsors', () => {
  let card: WildlifeSponsors;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new WildlifeSponsors();
    [game, player] = testGame(1);
  });

  it('play', () => {
    const birds = new Birds();
    const algae = new Algae();
    const largeConvoy = new LargeConvoy();
    game.projectDeck.drawPile.push(largeConvoy, algae, birds);

    card.play(player);

    expect(player.production.megacredits).to.eq(3);
    expect(player.cardsInHand).has.members([birds, largeConvoy]);
    expect(game.projectDeck.discardPile).contains(algae);
  });
});
