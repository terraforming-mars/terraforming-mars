import {expect} from 'chai';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {DiscordUser, parseStoredDiscordUser, toDiscordAuthUser} from '@/server/server/auth/discord';

describe('discord', () => {
  for (const run of [
    {globalName: 'Alice', avatar: 'hash', expected: {id: '111', provider: 'discord', name: 'Alice', avatar: 'hash'}},
    {globalName: null, avatar: null, expected: {id: '111', provider: 'discord', name: 'alice'}},
    {globalName: undefined, avatar: undefined, expected: {id: '111', provider: 'discord', name: 'alice'}},
  ]) {
    it('toDiscordAuthUser ' + JSON.stringify(run), () => {
      const profile: DiscordUser = {id: '111', username: 'alice', discriminator: '0', global_name: run.globalName, avatar: run.avatar, locale: 'en-US'};

      expect(toDiscordAuthUser(profile)).deep.eq(run.expected);
    });
  }

  it('parseStoredDiscordUser reads the whole profile', () => {
    const profile: DiscordUser = {id: '111', username: 'alice', discriminator: '0', global_name: 'Alice', locale: 'en-US'};

    expect(parseStoredDiscordUser(profile)).deep.eq({id: '111', provider: 'discord', name: 'Alice'});
  });

  it('parseStoredDiscordUser reads the trimmed user', () => {
    const stored: AuthUser = {id: '111', provider: 'discord', name: 'Alice', avatar: 'hash'};

    expect(parseStoredDiscordUser(stored)).deep.eq(stored);
  });
});
