import {expect} from 'chai';
import {DiscordUser, toDiscordAuthUser} from '@/server/server/auth/discord';

describe('discord', () => {
  for (const run of [
    {globalName: 'Alice', avatar: 'hash', expected: {id: 'discord:111', provider: 'discord', name: 'Alice', avatar: 'hash'}},
    {globalName: null, avatar: null, expected: {id: 'discord:111', provider: 'discord', name: 'alice'}},
    {globalName: undefined, avatar: undefined, expected: {id: 'discord:111', provider: 'discord', name: 'alice'}},
  ]) {
    it('toDiscordAuthUser ' + JSON.stringify(run), () => {
      const profile: DiscordUser = {id: '111', username: 'alice', discriminator: '0', global_name: run.globalName, avatar: run.avatar, locale: 'en-US'};

      expect(toDiscordAuthUser(profile)).deep.eq(run.expected);
    });
  }
});
