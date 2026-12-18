import {expect} from 'chai';
import {AuthGoogleCallback} from '@/server/routes/AuthGoogleCallback';
import {loginMetrics} from '@/server/routes/AuthCallback';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';

describe('AuthGoogleCallback', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    originalFetch = global.fetch;
    global.fetch = ((url: string) => {
      const body = url.endsWith('/token') ?
        {token_type: 'Bearer', access_token: 'token'} :
        {sub: '111', name: 'Alice Smith', picture: 'https://example.com/a.png'};
      return Promise.resolve(new Response(JSON.stringify(body)));
    }) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('logs in when the state matches', async () => {
    loginMetrics.logins.reset();
    scaffolding.req.headers.cookie = 'oauthState=abc';
    scaffolding.url = '/auth/google/callback?code=c&state=abc';

    await scaffolding.get(AuthGoogleCallback.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.found);
    expect(res.getHeader('Location')).eq('/login');

    const expected = {
      id: 'google:111',
      provider: 'google',
      name: 'Alice Smith',
      avatar: 'https://example.com/a.png',
    };
    expect(scaffolding.ctx.sessionManager.get('1234')?.authUser).deep.eq(expected);

    const values = (await loginMetrics.logins.get()).values;
    const count = values.find((v) => {
      const labels: Partial<Record<'provider' | 'result', string | number>> = v.labels;
      return labels.provider === 'google' && labels.result === 'success';
    });
    expect(count?.value).eq(1);
  });
});
