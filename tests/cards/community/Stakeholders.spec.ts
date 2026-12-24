import {expect} from 'chai';
import {Stakeholders} from '@/server/cards/community/Stakeholders';
import {CardType} from '@/common/cards/CardType';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('Stakeholders', () => {
  let card: Stakeholders;
  let player: TestPlayer;

  beforeEach(() => {
    card = new Stakeholders();
    [/* game */, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(player.megaCredits).to.eq(14);
    expect(player.cardsInHand).has.lengthOf(2);
    expect(player.cardsInHand[0].type).to.eq(CardType.EVENT);
    expect(player.cardsInHand[1].type).to.eq(CardType.EVENT);
  });
});
