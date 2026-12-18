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
import {SelectOption} from '@/server/inputs/SelectOption';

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
      yourTurn: player.getWaitingFor() !== undefined,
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

  for (const run of [
    {waitingOnYou: true, expected: true},
    {waitingOnYou: false, expected: false},
  ]) {
    it('marks a game in memory that is waiting on you ' + JSON.stringify(run), async () => {
      const [game, player, player2] = testGame(2);
      player.popWaitingFor();
      player2.popWaitingFor();
      (run.waitingOnYou ? player : player2).setWaitingFor(new SelectOption('Input'));
      await scaffolding.ctx.gameLoader.add(game);
      await accounts.addAccountSeat({accountId: 'account:alice', gameId: game.id, playerId: player.id, claimedTimeMillis: 1});

      await scaffolding.get(ApiMeGames.INSTANCE, res);

      const response: MyGamesResponse = JSON.parse(res.content);
      expect(response.games[0].yourTurn).eq(run.expected);
    });
  }

  it('does not know whether a game outside memory is waiting on you', async () => {
    const [game, player] = testGame(2);
    player.setWaitingFor(new SelectOption('Input'));
    await database.saveGame(game);
    await accounts.addAccountSeat({accountId: 'account:alice', gameId: game.id, playerId: player.id, claimedTimeMillis: 1});

    await scaffolding.get(ApiMeGames.INSTANCE, res);

    const response: MyGamesResponse = JSON.parse(res.content);
    expect(response.games[0].yourTurn).is.false;
  });
});
