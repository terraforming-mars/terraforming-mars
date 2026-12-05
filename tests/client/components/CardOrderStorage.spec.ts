import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {CardName} from '@/common/cards/CardName';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {useFakeLocalStorage} from './FakeLocalStorage';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('CardOrderStorage', () => {
  useFakeLocalStorage();

  afterEach(() => {
    vi.useRealTimers();
  });

  it('round-trips an order', () => {
    CardOrderStorage.updateCardOrder('p-foo', {[CardName.ANTS]: 1});
    expect(CardOrderStorage.getCardOrder('p-foo')).to.deep.eq({[CardName.ANTS]: 1});
  });

  it('returns an empty order when none is stored', () => {
    expect(CardOrderStorage.getCardOrder('p-none')).to.deep.eq({});
  });

  it('extends the expiry when an order is read', () => {
    vi.useFakeTimers({now: 0});
    CardOrderStorage.updateCardOrder('p-refresh', {[CardName.ANTS]: 1});
    vi.setSystemTime(60 * DAY_MS);
    CardOrderStorage.getCardOrder('p-refresh');
    vi.setSystemTime(120 * DAY_MS);
    expect(CardOrderStorage.getCardOrder('p-refresh')).to.deep.eq({[CardName.ANTS]: 1});
  });
});
