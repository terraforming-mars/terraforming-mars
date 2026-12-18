import {expect} from 'chai';
import {isAccountId, newAccountId, toDisplayName} from '@/server/server/auth/Account';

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

  for (const run of [
    {name: 'Alice', expected: 'Alice'},
    {name: '  Alice  ', expected: 'Alice'},
    {name: 'a'.repeat(25), expected: 'a'.repeat(20)},
  ]) {
    it('toDisplayName ' + JSON.stringify(run), () => {
      expect(toDisplayName(run.name)).eq(run.expected);
    });
  }
});
