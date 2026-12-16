import {expect} from 'chai';
import {AuthDiscordStart} from '@/server/routes/AuthDiscordStart';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';
import {CookieName} from '@/server/server/auth/CookieName';

describe('AuthDiscordStart', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;
  let originalClientId: string | undefined;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    originalClientId = process.env.DISCORD_CLIENT_ID;
  });

  afterEach(() => {
    if (originalClientId === undefined) {
      delete process.env.DISCORD_CLIENT_ID;
    } else {
      process.env.DISCORD_CLIENT_ID = originalClientId;
    }
  });

  it('refuses when Discord login is not configured', async () => {
    delete process.env.DISCORD_CLIENT_ID;
    scaffolding.url = '/auth/discord/start';

    await scaffolding.get(AuthDiscordStart.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.forbidden);
  });

  it('sends the browser to Discord with the state it stored in a cookie', async () => {
    process.env.DISCORD_CLIENT_ID = 'test-client-id';
    scaffolding.url = '/auth/discord/start';

    await scaffolding.get(AuthDiscordStart.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.found);
    const match = /^oauthState=([^;]+);.*SameSite=Lax/.exec(String(res.getHeader('Set-Cookie')));
    expect(match).is.not.null;
    const location = new URL(String(res.getHeader('Location')));
    expect(location.origin + location.pathname).eq('https://discord.com/oauth2/authorize');
    expect(location.searchParams.get('client_id')).eq('test-client-id');
    expect(location.searchParams.get('state')).eq(match![1]);
  });

  for (const run of [
    {name: 'a page on this server', redirect: '/player?id=p123', expected: '%2Fplayer%3Fid%3Dp123'},
    {name: 'no redirect', redirect: undefined, expected: 'deleted'},
    {name: 'another site', redirect: 'https://example.com/', expected: 'deleted'},
    {name: 'another site without a scheme', redirect: '//example.com/', expected: 'deleted'},
    {name: 'another site with a backslash', redirect: '/\\example.com/', expected: 'deleted'},
    {name: 'another site after a tab', redirect: '/\t/example.com/', expected: 'deleted'},
    {name: 'another site after a newline', redirect: '/\n/example.com/', expected: 'deleted'},
    {name: 'another site after a dot segment', redirect: '/.//localhost//example.com/', expected: 'deleted'},
    {name: 'no host', redirect: '//', expected: 'deleted'},
  ] as const) {
    it('remembers only a redirect to this server: ' + run.name, async () => {
      process.env.DISCORD_CLIENT_ID = 'test-client-id';
      scaffolding.url = '/auth/discord/start' + (run.redirect === undefined ? '' : '?redirect=' + encodeURIComponent(run.redirect));

      await scaffolding.get(AuthDiscordStart.INSTANCE, res);

      expect(res.cookie(CookieName.loginRedirect)).eq(run.expected);
    });
  }
});
