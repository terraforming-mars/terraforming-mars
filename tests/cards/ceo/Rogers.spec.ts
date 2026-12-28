import {expect} from 'chai';
import {Rogers} from '../../../src/server/cards/ceos/Rogers';
import {IGame} from '../../../src/server/IGame';
import {setVenusScaleLevel} from '@tests/TestingUtils';
import {assertCanOnlyActOncePerGame} from '@tests/ceos/ceoAssertions';
import {TestPlayer} from '../../TestPlayer';
import {testGame} from '../../TestGame';
import {CardName} from '@/common/cards/CardName';
import {newProjectCard} from '@/server/createCard';

describe('Rogers', () => {
  let card: Rogers;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new Rogers();
    [game, player] = testGame(1, {expansions: {ceo: true}});
    player.playedCards.push(card);
    player.megaCredits = 30;
  });

  it('Can only act once per game', () => {
    assertCanOnlyActOncePerGame(card, player, /* opgActionIsActive= */ true);
  });

  for (const run of [
    {cardName: CardName.LOCAL_SHADING, expected: 3},
    {cardName: CardName.VENUS_GOVERNOR, expected: 6}, // 2 Venus tags
  ] as const) {
    it('Takes OPG action, cards discounted ' + JSON.stringify(run.cardName), () => {
      const candidate = newProjectCard(run.cardName)!;
      expect(card.getCardDiscount(player, candidate)).eq(0);

      card.action();
      expect(card.opgActionIsActive).is.true;

      expect(card.getCardDiscount(player, candidate)).eq(run.expected);
    });
  }

  for (const run of [
    {cardName: CardName.ISHTAR_MINING, venus: 0, expected: true},
    {cardName: CardName.VENUSIAN_ANIMALS, venus: 0, expected: true},
    {cardName: CardName.ROTATOR_IMPACTS, venus: 16, expected: false}, // No Venus tag
  ] as const) {
    it('Takes OPG action, ignores global requirements only on Venus cards ' + JSON.stringify(run), () => {
      setVenusScaleLevel(game, run.venus);
      const candidate = newProjectCard(run.cardName)!;
      expect(candidate.canPlay(player)).is.false;

      card.action();
      expect(card.opgActionIsActive).is.true;

      expect(candidate.canPlay(player)).eq(run.expected);
    });
  }
});
