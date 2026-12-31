import {expect} from 'chai';
import {Reset} from '@/server/routes/Reset';
import {Game} from '@/server/Game';
import {statusCode} from '@/common/http/statusCode';
import {TestPlayer} from '../TestPlayer';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';

describe('Reset', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
  });

  it('refuses a seat claimed by someone else', async () => {
    const player = TestPlayer.BLACK.newPlayer();
    const game = Game.newInstance('game-id', [player], player.id, 'spectatorid', {experiment: {auth: true}});
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = 'discord:111';
    scaffolding.ctx.requireLoginEnabled = true;
    scaffolding.ctx.user = {id: 'discord:222', provider: 'discord', name: 'bob'};

    scaffolding.url = '/reset?id=' + player.id;
    await scaffolding.get(Reset.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.forbidden);
  });
});
