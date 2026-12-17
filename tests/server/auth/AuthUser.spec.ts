import {expect} from 'chai';
import {authUserId, configuredLoginProviders, providerId, toAuthUserId} from '@/server/server/auth/AuthUser';

describe('AuthUser', () => {
  for (const run of [
    {value: '123', expected: 'discord:123'},
    {value: 'discord:123', expected: 'discord:123'},
  ]) {
    it('toAuthUserId ' + JSON.stringify(run), () => {
      expect(toAuthUserId(run.value)).eq(run.expected);
    });
  }

  for (const value of ['', 'discord:', 'discordx', 'other:123', ':123']) {
    it('toAuthUserId refuses ' + JSON.stringify(value), () => {
      expect(() => toAuthUserId(value)).to.throw(/Invalid user id/);
    });
  }

  it('providerId', () => {
    expect(providerId('discord:123', 'discord')).eq('123');
  });

  it('authUserId', () => {
    expect(authUserId('discord', '123')).eq('discord:123');
  });

  for (const run of [
    {name: 'empty', profile: '{"id": ""}'},
    {name: 'missing', profile: '{}'},
    {name: 'a number', profile: '{"id": 123}'},
  ]) {
    it('authUserId refuses an id that is ' + run.name, () => {
      expect(() => authUserId('discord', JSON.parse(run.profile).id)).to.throw(/Invalid discord user id/);
    });
  }

  for (const run of [
    {env: {}, expected: []},
    {env: {DISCORD_CLIENT_ID: 'id'}, expected: []},
    {env: {DISCORD_CLIENT_SECRET: 'secret'}, expected: []},
    {env: {DISCORD_CLIENT_ID: 'id', DISCORD_CLIENT_SECRET: 'secret'}, expected: ['discord']},
  ]) {
    it('configuredLoginProviders ' + JSON.stringify(run), () => {
      expect(configuredLoginProviders(run.env)).deep.eq(run.expected);
    });
  }
});
