import {expect} from 'chai';
import {AuthDiscordCallback} from '@/server/routes/AuthDiscordCallback';
import {loginMetrics} from '@/server/routes/AuthCallback';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';
import {InMemoryAccountStore} from '../testing/InMemoryAccountStore';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';

describe('AuthDiscordCallback', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;
  let originalFetch: typeof global.fetch;
  let fetchCalls: number;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    originalFetch = global.fetch;
    fetchCalls = 0;
    global.fetch = ((url: string) => {
      fetchCalls++;
      const body = url.endsWith('/oauth2/token') ?
        {token_type: 'Bearer', access_token: 'token'} :
        {id: '111', username: 'alice', discriminator: '0', global_name: 'Alice', avatar: 'hash', locale: 'en-US'};
      return Promise.resolve(new Response(JSON.stringify(body)));
    }) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  for (const run of [
    {name: 'no state cookie', cookie: undefined, state: 'abc'},
    {name: 'no state parameter', cookie: 'abc', state: undefined},
    {name: 'different state', cookie: 'abc', state: 'xyz'},
  ]) {
    it('refuses the login: ' + run.name, async () => {
      loginMetrics.logins.reset();
      if (run.cookie !== undefined) {
        scaffolding.req.headers.cookie = 'oauthState=' + run.cookie;
      }
      scaffolding.url = '/auth/discord/callback?code=c' + (run.state === undefined ? '' : '&state=' + run.state);

      await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

      expect(res.statusCode).eq(statusCode.forbidden);
      expect(fetchCalls).eq(0);
      const values = (await loginMetrics.logins.get()).values;
      const count = values.find((v) => {
        const labels: Partial<Record<'provider' | 'result', string | number>> = v.labels;
        return labels.provider === 'discord' && labels.result === 'bad_state';
      });
      expect(count?.value).eq(1);
    });
  }

  it('logs in when the state matches', async () => {
    scaffolding.req.headers.cookie = 'oauthState=abc';
    scaffolding.url = '/auth/discord/callback?code=c&state=abc';

    await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.found);
    const cookies = res.getHeader('Set-Cookie') as unknown as Array<string>;
    expect(cookies[0]).to.match(/^oauthState=deleted;/);
    expect(cookies[1]).to.match(/^sessionId=1234;/);
    expect(res.getHeader('Location')).eq('/login');
  });

  for (const run of [
    {cookie: '%2Fplayer%3Fid%3Dp123', expected: '/player?id=p123'},
    {cookie: 'https%3A%2F%2Fexample.com%2F', expected: '/login'},
    {cookie: '%2F%2Fexample.com%2F', expected: '/login'},
    {cookie: '%2F%09%2Fexample.com%2F', expected: '/login'},
    {cookie: '%2F.%2F%2Fexample.com%2F', expected: '/login'},
    {cookie: '%E0%A4%A', expected: '/login'},
  ] as const) {
    it('returns to the page the login started from ' + JSON.stringify(run), async () => {
      scaffolding.req.headers.cookie = 'oauthState=abc; loginRedirect=' + run.cookie;
      scaffolding.url = '/auth/discord/callback?code=c&state=abc';

      await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

      expect(res.getHeader('Location')).eq(run.expected);
    });
  }

  it('sends the browser back to the Vite client under npm run dev', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      scaffolding.req.headers.cookie = 'oauthState=abc';
      scaffolding.url = '/auth/discord/callback?code=c&state=abc';

      await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

      expect(res.getHeader('Location')).eq('http://localhost:5173/login');
    } finally {
      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }
    }
  });

  it('keeps only the id, display name and avatar in the session', async () => {
    scaffolding.req.headers.cookie = 'oauthState=abc';
    scaffolding.url = '/auth/discord/callback?code=c&state=abc';

    await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

    expect(scaffolding.ctx.sessionManager.get('1234')?.authUser).deep.eq({id: 'discord:111', provider: 'discord', name: 'Alice', avatar: 'hash'});
  });

  for (const run of [
    {error: 'access_denied', expected: 'cancelled'},
    {error: 'server_error', expected: 'failure'},
  ] as const) {
    it('returns to the login page when Discord sends an error ' + JSON.stringify(run), async () => {
      loginMetrics.logins.reset();
      scaffolding.req.headers.cookie = 'oauthState=abc; loginRedirect=%2Fplayer%3Fid%3Dp123';
      scaffolding.url = '/auth/discord/callback?error=' + run.error + '&state=abc';

      await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

      expect(res.statusCode).eq(statusCode.found);
      expect(res.getHeader('Location')).eq('/login?redirect=%2Fplayer%3Fid%3Dp123');
      expect(fetchCalls).eq(0);
      const values = (await loginMetrics.logins.get()).values;
      const count = values.find((v) => {
        const labels: Partial<Record<'provider' | 'result', string | number>> = v.labels;
        return labels.provider === 'discord' && labels.result === run.expected;
      });
      expect(count?.value).eq(1);
    });
  }

  it('gives a first login an account', async () => {
    const database = new InMemoryDatabase();
    const accounts = new InMemoryAccountStore();
    database.accounts = accounts;
    setTestDatabase(database);
    try {
      scaffolding.req.headers.cookie = 'oauthState=abc';
      scaffolding.url = '/auth/discord/callback?code=c&state=abc';

      await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

      const accountId = scaffolding.ctx.sessionManager.get('1234')?.accountId;
      expect(accountId).matches(/^account:/);
      expect(await accounts.getAccountIdForLogin('discord:111')).eq(accountId);
      expect((await accounts.getAccount(accountId!))?.displayName).eq('Alice');
      expect(res.getHeader('Location')).eq('/me');
    } finally {
      restoreTestDatabase();
    }
  });

  it('logs a returning login into its account', async () => {
    const database = new InMemoryDatabase();
    const accounts = new InMemoryAccountStore();
    database.accounts = accounts;
    await accounts.createAccount({id: 'account:abc', displayName: 'A', createdTimeMillis: 0}, 'discord:111');
    setTestDatabase(database);
    try {
      scaffolding.req.headers.cookie = 'oauthState=abc';
      scaffolding.url = '/auth/discord/callback?code=c&state=abc';

      await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

      expect(scaffolding.ctx.sessionManager.get('1234')?.accountId).eq('account:abc');
    } finally {
      restoreTestDatabase();
    }
  });

  it('gives no account when the database does not support accounts', async () => {
    scaffolding.req.headers.cookie = 'oauthState=abc';
    scaffolding.url = '/auth/discord/callback?code=c&state=abc';

    await scaffolding.get(AuthDiscordCallback.INSTANCE, res);

    expect(scaffolding.ctx.sessionManager.get('1234')?.accountId).is.undefined;
  });
});
