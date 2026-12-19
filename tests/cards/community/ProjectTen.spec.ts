import {expect} from 'chai';
import {ProjectTen} from '@/server/cards/community/ProjectTen';
import {TharsisRepublic} from '@/server/cards/corporation/TharsisRepublic';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {fakeCard} from '../../TestingUtils';

describe('ProjectTen', () => {
  let card: ProjectTen;
  let player: TestPlayer;

  beforeEach(() => {
    card = new ProjectTen();
    [/* game */, player] = testGame(1);
  });

  it('Keeps the starting hand for free', () => {
    for (let i = 0; i < 10; i++) {
      player.cardsInHand.push(fakeCard());
    }

    player.playCorporationCard(card);

    expect(player.megaCredits).to.eq(45);
    expect(player.cardsInHand).has.lengthOf(10);
  });

  it('Later cards cost the usual amount', () => {
    player.playCorporationCard(card);

    expect(player.cardCost).to.eq(3);
  });

  it('No refund as a second corporation', () => {
    player.playCorporationCard(new TharsisRepublic());
    player.megaCredits = 0;
    for (let i = 0; i < 4; i++) {
      player.cardsInHand.push(fakeCard());
    }

    player.playCorporationCard(card);

    expect(player.megaCredits).to.eq(45);
  });
});
