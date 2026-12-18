import {expect} from 'chai';
import {ApiPlayer} from '../../src/server/routes/ApiPlayer';
import {Game} from '../../src/server/Game';
import {TestPlayer} from '../TestPlayer';
import {MockResponse} from './HttpMocks';
import {PlayerViewModel} from '../../src/common/models/PlayerModel';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {LoginRequiredResponse} from '@/common/app/LoginRequiredResponse';
import {IGame} from '@/server/IGame';
import {handlerMetrics} from '@/server/routes/Handler';
import {InMemoryAccountStore} from '../testing/InMemoryAccountStore';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';

describe('ApiPlayer', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
  });

  it('no parameter', async () => {
    scaffolding.url = '/api/player';
    await scaffolding.get(ApiPlayer.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).eq('Bad request: missing id parameter');
  });

  it('fails invalid player id', async () => {
    scaffolding.url = '/api/player?id=googoo';
    await scaffolding.get(ApiPlayer.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).eq('Bad request: invalid player id');
  });

  it('fails game not found', async () => {
    scaffolding.url = '/api/player?id=p123';
    await scaffolding.get(ApiPlayer.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.notFound);
    expect(res.content).eq('Not found');
  });

  it('pulls player', async () => {
    const player = TestPlayer.BLACK.newPlayer();
    scaffolding.url = '/api/player?id=' + player.id;
    const game = Game.newInstance('game-id', [player], player.id, 'spectatorid');
    await scaffolding.ctx.gameLoader.add(game);
    await scaffolding.get(ApiPlayer.INSTANCE, res);
    const response: PlayerViewModel = JSON.parse(res.content);
    expect(response.id).eq(player.id);
  });

  it('refuses a seat claimed by someone else', async () => {
    const player = TestPlayer.BLACK.newPlayer();
    const game = Game.newInstance('game-id', [player], player.id, 'spectatorid');
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = 'discord:111';
    scaffolding.ctx.requireLoginEnabled = true;
    scaffolding.ctx.user = {id: 'discord:222', provider: 'discord', name: 'bob'};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.forbidden);
  });

  const alice: AuthUser = {id: 'discord:111', provider: 'discord', name: 'alice'};
  const bob: AuthUser = {id: 'discord:222', provider: 'discord', name: 'bob'};

  function loginRequiredGame(): [IGame, TestPlayer, TestPlayer] {
    const player = TestPlayer.BLUE.newPlayer();
    const player2 = TestPlayer.RED.newPlayer();
    const game = Game.newInstance('gameid', [player, player2], player.id, 'spectatorid', {experiment: {auth: true}});
    scaffolding.ctx.requireLoginEnabled = true;
    return [game, player, player2];
  }

  function expectSpectatorRedirect() {
    expect(res.statusCode).eq(statusCode.forbidden);
    const response: LoginRequiredResponse = JSON.parse(res.content);
    expect(response.spectatorId).eq('spectatorid');
  }

  it('login required, not logged in', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.unauthorized);
    expect(player.owner).is.undefined;
  });

  it('login required, claims an unclaimed seat', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    let saves = 0;
    scaffolding.ctx.gameLoader.saveGame = () => {
      saves++;
      return Promise.resolve();
    };
    scaffolding.ctx.user = alice;
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
    expect(player.owner).eq(alice.id);
    expect(saves).eq(1);
  });

  it('login required, seat claimed by someone else', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = alice.id;
    scaffolding.ctx.user = bob;
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expectSpectatorRedirect();
    expect(player.owner).eq(alice.id);
  });

  it('login required, cannot claim a second seat', async () => {
    const [game, player, player2] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = alice.id;
    scaffolding.ctx.user = alice;
    scaffolding.url = '/api/player?id=' + player2.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expectSpectatorRedirect();
    expect(player2.owner).is.undefined;
  });

  it('login required, claims a second seat when multiple seats are allowed', async () => {
    const [game, player, player2] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = alice.id;
    scaffolding.ctx.user = alice;
    scaffolding.url = '/api/player?id=' + player2.id;

    await scaffolding.get(new ApiPlayer(true), res);

    expect(res.statusCode).eq(statusCode.ok);
    expect(player2.owner).eq(alice.id);
  });

  it('login required, turned off for the server', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.ctx.requireLoginEnabled = false;
    scaffolding.ctx.user = alice;
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
    expect(player.owner).is.undefined;
  });

  it('login required, turned off for the server, ignores a claimed seat', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.ctx.requireLoginEnabled = false;
    player.owner = alice.id;
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
  });

  it('login required, counts seat checks', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = alice.id;
    handlerMetrics.seatChecks.reset();
    scaffolding.url = '/api/player?id=' + player.id;

    scaffolding.ctx.user = bob;
    await scaffolding.get(ApiPlayer.INSTANCE, res);
    res = new MockResponse();
    scaffolding.ctx.user = alice;
    await scaffolding.get(ApiPlayer.INSTANCE, res);

    const values = (await handlerMetrics.seatChecks.get()).values;
    expect(values.find((v) => v.labels.result === 'authorized')?.value).eq(1);
    expect(values.find((v) => v.labels.result === 'unauthorized')?.value).eq(1);
  });

  it('login required, a claimed seat takes the display name', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.ctx.user = {...alice, name: 'Alice A.'};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(player.name).eq('Alice A.');
  });

  it('login required, a claim that fails to save is undone', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.ctx.gameLoader.saveGame = () => Promise.reject(new Error('disk full'));
    const name = player.name;
    scaffolding.ctx.user = alice;
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.internalServerError);
    expect(player.owner).is.undefined;
    expect(player.name).eq(name);
  });

  it('login required, a Google user claims an unclaimed seat', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.ctx.user = {id: 'google:111', provider: 'google', name: 'alice'};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
    expect(player.owner).eq('google:111');
  });

  it('login required, the same id at another provider is someone else', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = 'discord:111';
    scaffolding.ctx.user = {id: 'google:111', provider: 'google', name: 'alice'};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expectSpectatorRedirect();
    expect(player.owner).eq('discord:111');
  });

  it('login required, an account claims an unclaimed seat with its display name', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    scaffolding.ctx.user = alice;
    scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice A.', createdTimeMillis: 0};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
    expect(player.owner).eq('account:alice');
    expect(player.name).eq('Alice A.');
  });

  it('login required, an account opens its own seat', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = 'account:alice';
    scaffolding.ctx.user = alice;
    scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice', createdTimeMillis: 0};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
  });

  it('login required, another account cannot open a seat', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = 'account:alice';
    scaffolding.ctx.user = bob;
    scaffolding.ctx.account = {id: 'account:bob', displayName: 'Bob', createdTimeMillis: 0};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expectSpectatorRedirect();
    expect(player.owner).eq('account:alice');
  });

  it('login required, an account still opens a seat its login claimed before accounts', async () => {
    const [game, player] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = alice.id;
    scaffolding.ctx.user = alice;
    scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice', createdTimeMillis: 0};
    scaffolding.url = '/api/player?id=' + player.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.ok);
    expect(player.owner).eq(alice.id);
  });

  it('login required, an account cannot claim a second seat when its login claimed one before accounts', async () => {
    const [game, player, player2] = loginRequiredGame();
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = alice.id;
    scaffolding.ctx.user = alice;
    scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice', createdTimeMillis: 0};
    scaffolding.url = '/api/player?id=' + player2.id;

    await scaffolding.get(ApiPlayer.INSTANCE, res);

    expectSpectatorRedirect();
    expect(player2.owner).is.undefined;
  });

  it('login required, an account records the seat it claims', async () => {
    const database = new InMemoryDatabase();
    const accounts = new InMemoryAccountStore();
    database.accounts = accounts;
    setTestDatabase(database);
    try {
      const [game, player] = loginRequiredGame();
      await scaffolding.ctx.gameLoader.add(game);
      scaffolding.ctx.user = alice;
      scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice', createdTimeMillis: 0};
      scaffolding.url = '/api/player?id=' + player.id;

      await scaffolding.get(ApiPlayer.INSTANCE, res);

      const seats = await accounts.getAccountSeats('account:alice', 10);
      expect(seats.map((s) => [s.gameId, s.playerId])).deep.eq([[game.id, player.id]]);
    } finally {
      restoreTestDatabase();
    }
  });
});
