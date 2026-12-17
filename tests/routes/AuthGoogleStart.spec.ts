import {expect} from 'chai';
import {AuthGoogleStart} from '@/server/routes/AuthGoogleStart';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';

describe('AuthGoogleStart', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    scaffolding.ctx.loginProviders = ['google'];
    res = new MockResponse();
  });

  it('refuses when Google login is not configured', async () => {
    scaffolding.ctx.loginProviders = [];
    scaffolding.url = '/auth/google/start';

    await scaffolding.get(AuthGoogleStart.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.forbidden);
  });

  it('sends the browser to Google with the state it stored in a cookie', async () => {
    scaffolding.url = '/auth/google/start';

    await scaffolding.get(AuthGoogleStart.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.found);
    const match = /^oauthState=([^;]+);.*SameSite=Lax/.exec(String(res.getHeader('Set-Cookie')));
    expect(match).is.not.null;
    const location = new URL(String(res.getHeader('Location')));
    expect(location.origin + location.pathname).eq('https://accounts.google.com/o/oauth2/v2/auth');
    expect(location.searchParams.get('scope')).eq('openid profile');
    expect(location.searchParams.get('state')).eq(match![1]);
  });
});
