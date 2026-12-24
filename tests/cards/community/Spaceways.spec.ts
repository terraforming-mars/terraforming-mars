import {expect} from 'chai';
import {Spaceways} from '@/server/cards/community/Spaceways';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {fakeCard} from '../../TestingUtils';

describe('Spaceways', () => {
  let card: Spaceways;
  let player: TestPlayer;
  let player2: TestPlayer;

  beforeEach(() => {
    card = new Spaceways();
    [/* game */, player, player2] = testGame(2);
  });

  it('Should play', () => {
    player.playCorporationCard(card);

    expect(player.megaCredits).to.eq(42);
    expect(player.titanium).to.eq(2);
  });

  it('Owner plays a space event', () => {
    player.playedCards.push(card);
    player.playCard(fakeCard({type: CardType.EVENT, tags: [Tag.SPACE]}));

    expect(player.megaCredits).to.eq(2);
    expect(player.production.megacredits).to.eq(1);
  });

  it('Opponent plays a space event', () => {
    player.playedCards.push(card);
    player2.playCard(fakeCard({type: CardType.EVENT, tags: [Tag.SPACE]}));

    expect(player.megaCredits).to.eq(2);
    expect(player.production.megacredits).to.eq(0);
  });

  for (const run of [
    {type: CardType.EVENT, tags: [Tag.EARTH]},
    {type: CardType.AUTOMATED, tags: [Tag.SPACE]},
  ] as const) {
    it('Ignores ' + JSON.stringify(run), () => {
      player.playedCards.push(card);
      player.playCard(fakeCard({type: run.type, tags: [...run.tags]}));

      expect(player.megaCredits).to.eq(0);
      expect(player.production.megacredits).to.eq(0);
    });
  }
});
