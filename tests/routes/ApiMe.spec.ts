import {expect} from 'chai';
import {ApiMe} from '@/server/routes/ApiMe';
import {MeResponse} from '@/common/app/MeResponse';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';

describe('ApiMe', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    scaffolding.url = '/api/me';
  });

  it('refuses a caller without an account', async () => {
    scaffolding.ctx.user = {id: 'discord:111', provider: 'discord', name: 'Alice'};

    await scaffolding.get(ApiMe.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.unauthorized);
  });

  it('describes the account', async () => {
    scaffolding.ctx.user = {id: 'google:111', provider: 'google', name: 'Alice'};
    scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice A.', createdTimeMillis: 1234};

    await scaffolding.get(ApiMe.INSTANCE, res);

    const response: MeResponse = JSON.parse(res.content);
    expect(response).deep.eq({displayName: 'Alice A.', provider: 'google', createdTimeMillis: 1234});
  });
});
