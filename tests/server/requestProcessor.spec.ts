import {expect} from 'chai';
import {metricsPathOf, processRequest} from '../../src/server/server/requestProcessor';
import {MockRequest, MockResponse} from '../routes/HttpMocks';
import {ApiProfile} from '@/server/routes/ApiProfile';
import {Context} from '@/server/routes/IHandler';
import {SessionManager} from '@/server/server/auth/SessionManager';
import {InMemoryAccountStore} from '../testing/InMemoryAccountStore';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';

describe('requestProcessor', () => {
  it('routes a request from an allowed IP to a handler', async () => {
    // The default MockRequest socket address (127.0.0.1) is not on the blocklist.
    const req = new MockRequest();
    const res = new MockResponse();
    req.url = '/';
    await processRequest(req, res);

    expect(req.url).eq('/build/index.html');
  });

  it('keeps metrics labels stable across Vite builds', () => {
    expect(metricsPathOf('main-AbCd1234.js')).eq('main.js');
    expect(metricsPathOf('client-AbCd1234.css')).eq('client.css');
    expect(metricsPathOf('chunks/PlayerHome-AbCd1234.js')).eq('chunks/PlayerHome.js');
    expect(metricsPathOf('chunks/player-home-AbCd1234.js.map')).eq('chunks/player-home.js.map');
    expect(metricsPathOf('assets/PlayerHome-AbCd1234.png')).eq('assets/');
    expect(metricsPathOf('api/player')).eq('api/player');
  });

  it('waits for the routed handler to finish writing the response before returning', async () => {
    // ServeAsset reads the file asynchronously, so this exercises a handler
    // that suspends on a real await before writing headers/body.
    const req = new MockRequest();
    const res = new MockResponse();
    req.url = '/';

    await processRequest(req, res);

    expect(res.content.length).greaterThan(0);
    expect(res.getHeader('Content-Length')).eq(res.content.length);
  });

  it('reads the logged-in account from the database on each request', async () => {
    const accounts = new InMemoryAccountStore();
    const database = new InMemoryDatabase();
    database.accounts = accounts;
    setTestDatabase(database);
    const sessionManager = SessionManager.getInstance();
    const sessionId = await sessionManager.create({id: 'discord:111', provider: 'discord', name: 'alice'}, 'account:abc');
    const contexts: Array<Context> = [];
    const processProfileRequest = ApiProfile.INSTANCE.processRequest;
    ApiProfile.INSTANCE.processRequest = (_req, _res, ctx) => {
      contexts.push(ctx);
      return Promise.resolve();
    };
    try {
      const req = new MockRequest();
      req.url = '/api/profile';
      req.headers.cookie = 'sessionId=' + sessionId;

      await processRequest(req, new MockResponse());
      await accounts.createAccount({id: 'account:abc', displayName: 'Alice', createdTimeMillis: 0}, 'discord:111');
      await processRequest(req, new MockResponse());

      expect(contexts.map((ctx) => ctx.user?.id)).deep.eq(['discord:111', 'discord:111']);
      expect(contexts.map((ctx) => ctx.account?.displayName)).deep.eq([undefined, 'Alice']);
    } finally {
      ApiProfile.INSTANCE.processRequest = processProfileRequest;
      await sessionManager.expire(sessionId);
      restoreTestDatabase();
    }
  });
});
