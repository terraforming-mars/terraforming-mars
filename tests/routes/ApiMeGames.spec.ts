import {expect} from 'chai';
import {ApiMeGames} from '@/server/routes/ApiMeGames';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '@/common/http/statusCode';
import {InMemoryAccountStore} from '../testing/InMemoryAccountStore';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';
import {testGame} from '../TestGame';
import {MyGamesResponse} from '@/common/app/MyGamesResponse';

describe('ApiMeGames', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;
  let database: InMemoryDatabase;
  let accounts: InMemoryAccountStore;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    database = new InMemoryDatabase();
    accounts = new InMemoryAccountStore();
    database.accounts = accounts;
    setTestDatabase(database);
    scaffolding.ctx.user = {id: 'discord:111', provider: 'discord', name: 'Alice'};
    scaffolding.ctx.account = {id: 'account:alice', displayName: 'Alice', createdTimeMillis: 0};
  });

  afterEach(() => {
    restoreTestDatabase();
  });

  it('refuses a caller without an account', async () => {
    scaffolding.ctx.account = undefined;

    await scaffolding.get(ApiMeGames.INSTANCE, res);

    expect(res.statusCode).eq(statusCode.unauthorized);
  });

  it('describes a game in memory', async () => {
    const [game, player, player2] = testGame(2);
    await scaffolding.ctx.gameLoader.add(game);
    await accounts.addAccountSeat({accountId: 'account:alice', gameId: game.id, playerId: player.id, claimedTimeMillis: 1});

    await scaffolding.get(ApiMeGames.INSTANCE, res);

    const response: MyGamesResponse = JSON.parse(res.content);
    expect(response.games).deep.eq([{
      gameId: game.id,
      playerId: player.id,
      otherPlayers: [player2.name],
      generation: game.generation,
      finished: false,
      createdTimeMillis: game.createdTime.getTime(),
    }]);
  });

  it('describes a game from the database', async () => {
    const [game, player, player2] = testGame(2);
    await database.saveGame(game);
    await accounts.addAccountSeat({accountId: 'account:alice', gameId: game.id, playerId: player.id, claimedTimeMillis: 1});

    await scaffolding.get(ApiMeGames.INSTANCE, res);

    const response: MyGamesResponse = JSON.parse(res.content);
    expect(response.games.map((g) => [g.gameId, g.otherPlayers])).deep.eq([[game.id, [player2.name]]]);
  });

  it('lists only the seats of the caller, newest first', async () => {
    const [game1, player1] = testGame(2, {}, '1');
    const [game2, player2] = testGame(2, {}, '2');
    const [game3, player3] = testGame(2, {}, '3');
    for (const game of [game1, game2, game3]) {
      await scaffolding.ctx.gameLoader.add(game);
    }
    await accounts.addAccountSeat({accountId: 'account:alice', gameId: game1.id, playerId: player1.id, claimedTimeMillis: 1});
    await accounts.addAccountSeat({accountId: 'account:alice', gameId: game2.id, playerId: player2.id, claimedTimeMillis: 2});
    await accounts.addAccountSeat({accountId: 'account:bob', gameId: game3.id, playerId: player3.id, claimedTimeMillis: 3});

    await scaffolding.get(ApiMeGames.INSTANCE, res);

    const response: MyGamesResponse = JSON.parse(res.content);
    expect(response.games.map((g) => g.gameId)).deep.eq([game2.id, game1.id]);
  });

  it('skips a game that cannot be found', async () => {
    await accounts.addAccountSeat({accountId: 'account:alice', gameId: 'g-gone', playerId: 'p-gone', claimedTimeMillis: 1});

    await scaffolding.get(ApiMeGames.INSTANCE, res);

    const response: MyGamesResponse = JSON.parse(res.content);
    expect(response.games).deep.eq([]);
  });
});
