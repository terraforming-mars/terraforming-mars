import {expect} from 'chai';
import {ApiProfile} from '@/server/routes/ApiProfile';
import {ProfileResponse} from '@/common/app/ProfileResponse';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';

describe('ApiProfile', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    scaffolding.url = '/api/profile';
  });

  it('nobody logged in', async () => {
    await scaffolding.get(ApiProfile.INSTANCE, res);

    const response: ProfileResponse = JSON.parse(res.content);
    expect(response.user).is.undefined;
  });

  it('names the logged-in user', async () => {
    scaffolding.ctx.user = {id: 'discord:111', provider: 'discord', name: 'Alice'};

    await scaffolding.get(ApiProfile.INSTANCE, res);

    const response: ProfileResponse = JSON.parse(res.content);
    expect(response.user).deep.eq({name: 'Alice'});
  });

  it('lists the login providers', async () => {
    scaffolding.ctx.loginProviders = ['discord'];

    await scaffolding.get(ApiProfile.INSTANCE, res);

    const response: ProfileResponse = JSON.parse(res.content);
    expect(response.loginProviders).deep.eq(['discord']);
  });
});
