import {expect} from 'chai';
import {AbandonedSteelForge} from '@/server/cards/community/AbandonedSteelForge';
import {Tag} from '@/common/cards/Tag';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('AbandonedSteelForge', () => {
  let card: AbandonedSteelForge;
  let player: TestPlayer;

  beforeEach(() => {
    card = new AbandonedSteelForge();
    [/* game */, player] = testGame(1);
  });

  it('play', () => {
    card.play(player);

    expect(player.steel).to.eq(9);
    expect(player.cardsInHand).has.lengthOf(2);
    expect(player.cardsInHand[0].tags).includes(Tag.BUILDING);
    expect(player.cardsInHand[1].tags).includes(Tag.BUILDING);
  });
});
