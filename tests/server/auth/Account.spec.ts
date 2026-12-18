import {expect} from 'chai';
import {isAccountId, newAccountId} from '@/server/server/auth/Account';

describe('Account', () => {
  it('newAccountId', () => {
    const id = newAccountId();
    expect(id).matches(/^account:[0-9a-f-]{36}$/);
    expect(newAccountId()).not.eq(id);
  });

  for (const run of [
    {value: 'account:abc', expected: true},
    {value: 'account:', expected: false},
    {value: 'discord:123', expected: false},
    {value: 'abc', expected: false},
    {value: 3, expected: false},
  ]) {
    it('isAccountId ' + JSON.stringify(run), () => {
      expect(isAccountId(run.value)).eq(run.expected);
    });
  }
});
