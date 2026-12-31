import {expect} from 'chai';
import {gunzipSync} from 'zlib';
import {TfmBot} from '@/server/TfmBot';
import {IGame} from '@/server/IGame';
import {SelectOption} from '@/server/inputs/SelectOption';
import {SelectAmount} from '@/server/inputs/SelectAmount';
import {InputResponse} from '@/common/inputs/InputResponse';
import {testGame} from './TestGame';
import {TestPlayer} from './TestPlayer';
import {FakeGameLoader} from './routes/FakeGameLoader';

describe('TfmBot', () => {
  const realFetch = global.fetch;
  const realWarn = console.warn;
  const bot = new TfmBot('https://bot.example/move');
  let game: IGame;
  let person: TestPlayer;
  let botPlayer: TestPlayer;
  let gameLoader: FakeGameLoader;
  let requests: Array<{seat: string, view: {waitingFor: {title: string}}, refused: Array<string>}>;

  /** Has the bot give these answers, one after the other. */
  function answers(...list: Array<InputResponse | Error>) {
    global.fetch = async (_url, init) => {
      requests.push(JSON.parse(gunzipSync(init?.body as Buffer).toString()));
      const answer = list.shift();
      if (answer === undefined || answer instanceof Error) {
        throw answer ?? new Error('no answer left');
      }
      return new Response(JSON.stringify({answer}));
    };
  }

  beforeEach(async () => {
    [game, person, botPlayer] = testGame(2);
    person.popWaitingFor();
    botPlayer.popWaitingFor();
    botPlayer.bot = true;
    gameLoader = new FakeGameLoader();
    await gameLoader.add(game);
    requests = [];
    console.warn = () => {};
  });

  afterEach(() => {
    global.fetch = realFetch;
    console.warn = realWarn;
  });

  it('answers until the bot is asked nothing', async () => {
    const amounts: Array<number> = [];
    const second = new SelectAmount('second', 'ok', 0, 9).andThen((n) => {
      amounts.push(n); return undefined;
    });
    const first = new SelectAmount('first', 'ok', 0, 9).andThen((n) => {
      amounts.push(n); return undefined;
    });
    botPlayer.setWaitingFor(first, () => botPlayer.setWaitingFor(second));
    answers({type: 'amount', amount: 3}, {type: 'amount', amount: 7});

    await bot.play(game, gameLoader);

    expect(amounts).deep.eq([3, 7]);
    expect(requests.map((r) => r.view.waitingFor.title)).deep.eq(['first', 'second']);
    expect(requests[0].seat).eq(requests[1].seat);
  });

  it('leaves a person alone', async () => {
    person.setWaitingFor(new SelectOption('for a person'));
    answers();

    await bot.play(game, gameLoader);

    expect(requests).is.empty;
    expect(person.getWaitingFor()).is.not.undefined;
  });

  it('sends no names, no ids and no private messages', async () => {
    person.name = 'Ada';
    botPlayer.name = 'Grace';
    game.log('for everybody');
    game.log('for one', () => {}, {reservedFor: person});
    botPlayer.setWaitingFor(new SelectOption('pass'));
    answers({type: 'option'});

    await bot.play(game, gameLoader);

    const request = JSON.stringify(requests[0]);
    for (const secret of ['Ada', 'Grace', person.id, botPlayer.id, game.id, game.spectatorId, 'for one']) {
      expect(request).does.not.include(`"${secret}"`);
    }
    expect(request).includes('for everybody');
  });

  it('tells the bot why its answer was refused', async () => {
    botPlayer.setWaitingFor(new SelectAmount('amount', 'ok', 0, 2));
    answers({type: 'amount', amount: 9}, {type: 'amount', amount: 2});

    await bot.play(game, gameLoader);

    expect(requests.map((r) => r.refused.length)).deep.eq([0, 1]);
    expect(botPlayer.getWaitingFor()).is.undefined;
  });

  it('keeps the question when the bot can not be reached', async () => {
    botPlayer.setWaitingFor(new SelectOption('pass'));
    answers(new Error('offline'), {type: 'option'});

    await bot.play(game, gameLoader);
    expect(botPlayer.getWaitingFor()).is.not.undefined;

    await bot.play(game, gameLoader);
    expect(botPlayer.getWaitingFor()).is.undefined;
  });

  it('drops an answer to a game that was undone in the meantime', async () => {
    const [undone] = testGame(2);
    botPlayer.setWaitingFor(new SelectOption('pass'));
    answers({type: 'option'});
    const answered = global.fetch;
    global.fetch = (...args) => {
      gameLoader.getGame = async () => undone;
      return answered(...args);
    };

    await bot.play(game, gameLoader);

    expect(requests).has.length(1);
    expect(botPlayer.getWaitingFor()).is.not.undefined;
  });
});
