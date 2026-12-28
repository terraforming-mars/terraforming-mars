import {expect} from 'chai';
import {IPlayer} from '@/server/IPlayer';
import {IActionCard} from '@/server/cards/ICard';
import {ICeoCard} from '@/server/cards/ceos/ICeoCard';
import {forceGenerationEnd} from '@tests/TestingUtils';

/**
 * Asserts that `card` can act once, and never again.
 *
 * `opgActionIsActive` is the flag's expected value right after acting.
 */
export function assertCanOnlyActOncePerGame(card: IActionCard & ICeoCard, player: IPlayer, opgActionIsActive: boolean = false) {
  expect(card.isDisabled).is.false;
  expect(card.canAct(player)).is.true;
  expect(card.opgActionIsActive).is.false;

  card.action(player);

  expect(card.isDisabled).is.true;
  expect(card.canAct(player)).is.false;
  expect(card.opgActionIsActive).eq(opgActionIsActive);

  forceGenerationEnd(player.game);

  expect(card.isDisabled).is.true;
  expect(card.canAct(player)).is.false;
  expect(card.opgActionIsActive).is.false;
}
