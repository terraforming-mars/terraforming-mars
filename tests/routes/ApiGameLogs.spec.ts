import {expect} from 'chai';
import {ApiGameLogs} from '../../src/server/routes/ApiGameLogs';
import {Game} from '../../src/server/Game';
import {TestPlayer} from '../TestPlayer';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {use} from 'chai';
import chaiAsPromised from 'chai-as-promised';
import {testGame} from '@tests/TestGame';
import {statusCode} from '@/common/http/statusCode';
import {LogMessage} from '@/common/logs/LogMessage';
use(chaiAsPromised);

describe('ApiGameLogs', () => {
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
  });

  it('fails when id not provided', async () => {
    scaffolding.url = '/api/game/logs';
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).eq('Bad request: missing id parameter');
  });

  it('fails with invalid id', async () => {
    scaffolding.url = '/api/game/logs?id=game-id';
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).eq('Bad request: invalid participant id');
  });

  it('fails when game not found', async () => {
    scaffolding.url = '/api/game/logs?id=player-invalid-id';
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.notFound);
    expect(res.content).eq('Not found: game not found');
  });

  it('pulls logs when no generation provided', async () => {
    const [game, player] = testGame(1);
    scaffolding.url = '/api/game/logs?id=' + player.id;
    await scaffolding.ctx.gameLoader.add(game);
    game.log('Generation ${0}', (b) => b.forNewGeneration().number(50));
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    const messages = JSON.parse(res.content);
    expect(messages.length).gt(1);
    expect(messages[messages.length - 1].message).eq('Generation ${0}');
    expect(messages[messages.length - 1].data[0].value).eq('50');
  });

  it('pulls logs for most recent generation', async () => {
    const [game, player] = testGame(1);
    scaffolding.url = '/api/game/logs?id=' + player.id + '&generation=50';
    await scaffolding.ctx.gameLoader.add(game);
    game.log('Generation ${0}', (b) => b.forNewGeneration().number(50));
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    const messages = JSON.parse(res.content);
    expect(messages).has.length(1);
    expect(messages[messages.length - 1].message).eq('Generation ${0}');
    expect(messages[messages.length - 1].data[0].value).eq('50');
  });

  it('pulls full current generation when explicitly requested', async () => {
    const [game, player] = testGame(1);
    await scaffolding.ctx.gameLoader.add(game);

    game.gameLog.length = 0;
    game.log('Generation ${0}', (b) => b.forNewGeneration().number(1));
    for (let i = 0; i < 60; i++) {
      game.log(`Log ${i}`);
    }

    scaffolding.url = '/api/game/logs?id=' + player.id + '&generation=1';
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    const messages = JSON.parse(res.content);

    expect(messages).has.length(61);
    expect(messages[0].message).eq('Generation ${0}');
    expect(messages[messages.length - 1].message).eq('Log 59');
  });

  it('pulls logs for first generation', async () => {
    const [game, player] = testGame(1);
    scaffolding.url = '/api/game/logs?id=' + player.id;
    await scaffolding.ctx.gameLoader.add(game);
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    const messages = JSON.parse(res.content);
    expect(messages.length).gt(1);
    expect(messages[messages.length - 1].message).eq('Generation ${0}');
    expect(messages[messages.length - 1].data[0].value).eq('1');
  });

  it('pulls logs for missing generation', async () => {
    const [game, player] = testGame(1);
    scaffolding.url = '/api/game/logs?id=' + player.id + '&generation=2';
    await scaffolding.ctx.gameLoader.add(game);
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    const messages = JSON.parse(res.content);
    expect(messages).is.empty;
  });

  [
    {idx: 0, color: 'Yellow'},
    {idx: 1, color: 'Orange'},
    {idx: 2, color: 'Blue'},
  ].forEach((entry) => {
    it('omits private logs for other players: ' + entry.color, async () => {
      const yellowPlayer = TestPlayer.YELLOW.newPlayer();
      const orangePlayer = TestPlayer.ORANGE.newPlayer();
      const bluePlayer = TestPlayer.BLUE.newPlayer();

      const players = [yellowPlayer, orangePlayer, bluePlayer];
      const playerUnderTest = players[entry.idx];

      const game = Game.newInstance('game-id', players, yellowPlayer.id, 'spectatorid');
      await scaffolding.ctx.gameLoader.add(game);

      // Remove logs to-date to simplify the test
      game.gameLog.length = 0;
      game.log('All players see this.');
      game.log('Yellow player sees this.', (_b) => {}, {reservedFor: yellowPlayer});
      game.log('Orange player sees this.', (_b) => {}, {reservedFor: orangePlayer});
      game.log('Blue player sees this.', (_b) => {}, {reservedFor: bluePlayer});

      scaffolding.url = '/api/game/logs?id=' + playerUnderTest.id;
      await scaffolding.get(ApiGameLogs.INSTANCE, res);
      const messages = JSON.parse(res.content);

      expect(messages).has.length(2);
      expect(messages[0].message).eq('All players see this.');
      expect(messages[1].message).eq(`${entry.color} player sees this.`);
    });
  });

  it('refuses a seat claimed by someone else', async () => {
    const player = TestPlayer.BLACK.newPlayer();
    const game = Game.newInstance('game-id', [player], player.id, 'spectatorid', {experiment: {auth: true}});
    await scaffolding.ctx.gameLoader.add(game);
    player.owner = 'discord:111';
    scaffolding.ctx.requireLoginEnabled = true;
    scaffolding.ctx.user = {id: 'discord:222', provider: 'discord', name: 'bob'};

    scaffolding.url = '/api/game/logs?id=' + player.id;
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.forbidden);
  });

  // Each run starts with a client that has lines a, b and c, with timestamps 1, 2 and 3.
  for (const run of [
    {
      description: 'first request',
      query: 'from=0',
      log: [['a', 1], ['b', 2], ['c', 3]],
      expected: {from: 0, messages: ['a', 'b', 'c'], cursor: {lines: 3, timestamp: 3}},
    },
    {
      description: 'empty log',
      query: 'from=0',
      log: [],
      expected: {from: 0, messages: [], cursor: undefined},
    },
    {
      description: 'nothing new',
      query: 'from=3&last=3',
      log: [['a', 1], ['b', 2], ['c', 3]],
      expected: {from: 3, messages: [], cursor: {lines: 3, timestamp: 3}},
    },
    {
      description: 'new lines',
      query: 'from=3&last=3',
      log: [['a', 1], ['b', 2], ['c', 3], ['d', 4], ['e', 5]],
      expected: {from: 3, messages: ['d', 'e'], cursor: {lines: 5, timestamp: 5}},
    },
    {
      description: 'undo',
      query: 'from=3&last=3',
      log: [['a', 1], ['b', 2]],
      expected: {from: 0, messages: ['a', 'b'], cursor: {lines: 2, timestamp: 2}},
    },
    {
      description: 'undo, then the same number of lines',
      query: 'from=3&last=3',
      log: [['a', 1], ['b', 2], ['x', 6]],
      expected: {from: 0, messages: ['a', 'b', 'x'], cursor: {lines: 3, timestamp: 6}},
    },
    {
      description: 'undo, then more lines',
      query: 'from=3&last=3',
      log: [['a', 1], ['b', 2], ['x', 6], ['y', 7]],
      expected: {from: 0, messages: ['a', 'b', 'x', 'y'], cursor: {lines: 4, timestamp: 7}},
    },
    {
      description: 'missing last',
      query: 'from=3',
      log: [['a', 1], ['b', 2], ['c', 3]],
      expected: {from: 0, messages: ['a', 'b', 'c'], cursor: {lines: 3, timestamp: 3}},
    },
  ] as const) {
    it('pulls a log update: ' + run.description, async () => {
      const [game, player] = testGame(1);
      await scaffolding.ctx.gameLoader.add(game);
      game.gameLog.length = 0;
      for (const [message, timestamp] of run.log) {
        game.log(message);
        game.gameLog[game.gameLog.length - 1].timestamp = timestamp;
      }

      scaffolding.url = `/api/game/logs?id=${player.id}&${run.query}`;
      await scaffolding.get(ApiGameLogs.INSTANCE, res);
      const update = JSON.parse(res.content);

      expect(update.from).eq(run.expected.from);
      expect(update.messages.map((message: LogMessage) => message.message)).deep.eq(run.expected.messages);
      expect(update.cursor).deep.eq(run.expected.cursor);
    });
  }

  it('counts but omits private lines for other players in a log update', async () => {
    const [game, player, player2] = testGame(2);
    await scaffolding.ctx.gameLoader.add(game);
    game.gameLog.length = 0;
    game.log('Everyone sees this.');
    game.log('Only player 2 sees this.', (_b) => {}, {reservedFor: player2});
    game.gameLog[1].timestamp = 1234;

    scaffolding.url = '/api/game/logs?id=' + player.id + '&from=0';
    await scaffolding.get(ApiGameLogs.INSTANCE, res);
    const update = JSON.parse(res.content);

    expect(update.messages).has.length(1);
    expect(update.messages[0].message).eq('Everyone sees this.');
    expect(update.cursor).deep.eq({lines: 2, timestamp: 1234});
  });
});
