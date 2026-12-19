import {expect} from 'chai';
import {MaraboutShiritori} from '@/server/cards/community/MaraboutShiritori';
import {Research} from '@/server/cards/base/Research';
import {Game} from '@/server/Game';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {cast} from '@/common/utils/utils';
import {Tag} from '@/common/cards/Tag';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {fakeCard} from '../../TestingUtils';

describe('MaraboutShiritori', () => {
  let card: MaraboutShiritori;
  let player: TestPlayer;

  beforeEach(() => {
    card = new MaraboutShiritori();
    [/* game */, player] = testGame(1);
    player.playedCards.push(card);
  });

  for (const run of [
    {last: [Tag.SCIENCE], next: [Tag.SCIENCE, Tag.BUILDING], expected: 3},
    {last: [Tag.SCIENCE], next: [Tag.BUILDING], expected: 0},
    {last: [Tag.WILD], next: [Tag.BUILDING], expected: 3},
    {last: [], next: [Tag.BUILDING], expected: 0},
  ] as const) {
    it('Discount ' + JSON.stringify(run), () => {
      player.playCard(fakeCard({type: CardType.AUTOMATED, tags: [...run.last]}));

      expect(card.getCardDiscount(player, fakeCard({tags: [...run.next]}))).to.eq(run.expected);
    });
  }

  it('Preludes do not count as the last project card', () => {
    player.playCard(fakeCard({type: CardType.AUTOMATED, tags: [Tag.SCIENCE]}));
    player.playCard(fakeCard({type: CardType.PRELUDE, tags: [Tag.BUILDING]}));

    expect(card.getCardDiscount(player, fakeCard({tags: [Tag.SCIENCE]}))).to.eq(3);
  });

  it('Resets each generation', () => {
    player.playCard(fakeCard({type: CardType.AUTOMATED, tags: [Tag.SCIENCE]}));
    card.onProductionPhase();

    expect(card.getCardDiscount(player, fakeCard({tags: [Tag.SCIENCE]}))).to.eq(0);
  });

  it('Remembers the last tags after a reload', () => {
    player.playCard(new Research());

    expect(card.getCardDiscount(player, fakeCard({tags: [Tag.SCIENCE]}))).to.eq(3);

    const reloaded = Game.deserialize(player.game.serialize());
    const reloadedPlayer = reloaded.getPlayerById(player.id);
    const reloadedCard = cast(reloadedPlayer.tableau.get(CardName.MARABOUT_SHIRITORI), MaraboutShiritori);

    expect(reloadedCard.getCardDiscount(reloadedPlayer, fakeCard({tags: [Tag.SCIENCE]}))).to.eq(3);
  });
});
