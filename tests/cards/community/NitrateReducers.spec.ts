import {expect} from 'chai';
import {NitrateReducers} from '@/server/cards/community/NitrateReducers';
import {Tag} from '@/common/cards/Tag';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('NitrateReducers', () => {
  let card: NitrateReducers;
  let player: TestPlayer;

  beforeEach(() => {
    card = new NitrateReducers();
    [/* game */, player] = testGame(1, {expansions: {venus: true}});
  });

  it('play', () => {
    card.play(player);

    expect(player.production.megacredits).to.eq(3);
    expect(player.cardsInHand).has.lengthOf(2);
    expect(player.cardsInHand[0].tags).includes(Tag.MICROBE);
    expect(player.cardsInHand[1].tags).includes(Tag.MICROBE);
  });
});
