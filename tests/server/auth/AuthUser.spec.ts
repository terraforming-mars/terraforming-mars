import {expect} from 'chai';
import {authUserId, configuredLoginProviders, providerId, toAuthUserId} from '@/server/server/auth/AuthUser';

describe('AuthUser', () => {
  for (const run of [
    {value: '123', expected: 'discord:123'},
    {value: 'discord:123', expected: 'discord:123'},
    {value: 'google:123', expected: 'google:123'},
  ]) {
    it('toAuthUserId ' + JSON.stringify(run), () => {
      expect(toAuthUserId(run.value)).eq(run.expected);
    });
  }

  for (const value of ['', 'discord:', 'google:', 'discordx', 'other:123', ':123']) {
    it('toAuthUserId refuses ' + JSON.stringify(value), () => {
      expect(() => toAuthUserId(value)).to.throw(/Invalid user id/);
    });
  }

  it('providerId', () => {
    expect(providerId('discord:123', 'discord')).eq('123');
    expect(providerId('google:123', 'discord')).is.undefined;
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
    {env: {GOOGLE_CLIENT_ID: 'id'}, expected: []},
    {env: {GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret'}, expected: ['google']},
    {
      env: {DISCORD_CLIENT_ID: 'id', DISCORD_CLIENT_SECRET: 'secret', GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret'},
      expected: ['discord', 'google'],
    },
  ]) {
    it('configuredLoginProviders ' + JSON.stringify(run), () => {
      expect(configuredLoginProviders(run.env)).deep.eq(run.expected);
    });
  }
});
