import {expect} from 'chai';
import {GoogleUser, toGoogleAuthUser} from '@/server/server/auth/google';

describe('google', () => {
  for (const run of [
    {
      name: 'Alice Smith',
      givenName: 'Alice',
      picture: 'https://example.com/a.png',
      expected: {id: 'google:111', provider: 'google', name: 'Alice', avatar: 'https://example.com/a.png'},
    },
    {
      name: 'Alice Smith',
      givenName: undefined,
      picture: undefined,
      expected: {id: 'google:111', provider: 'google', name: 'Alice Smith'},
    },
    {
      name: 'Alice Smith',
      givenName: '',
      picture: undefined,
      expected: {id: 'google:111', provider: 'google', name: 'Alice Smith'},
    },
    {
      name: undefined,
      givenName: undefined,
      picture: '',
      expected: {id: 'google:111', provider: 'google', name: 'Google user'},
    },
  ]) {
    it('toGoogleAuthUser ' + JSON.stringify(run), () => {
      const profile: GoogleUser = {sub: '111', name: run.name, given_name: run.givenName, picture: run.picture};

      expect(toGoogleAuthUser(profile)).deep.eq(run.expected);
    });
  }
});
