import {expect} from 'chai';
import {BoardName} from '../../src/common/boards/BoardName';
import {ApiCreateGame} from '../../src/server/routes/ApiCreateGame';
import {MockRequest, MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '../../src/common/http/statusCode';
import {NewGameConfig} from '../../src/common/game/NewGameConfig';
import {RandomMAOptionType} from '../../src/common/ma/RandomMAOptionType';
import {SimpleGameModel} from '../../src/common/models/SimpleGameModel';
import {FakeClock} from '../common/FakeClock';
import {CardName} from '../../src/common/cards/CardName';
import {definedOrThrow} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';

// A complete create-game request for a one-player game.
function newGameConfigForTest(): NewGameConfig {
  return {
    players: [{
      name: 'a',
      color: 'blue',
      beginner: false,
      handicap: 0,
      first: true,
    }],
    expansions: {
      corpera: true,
      promo: false,
      venus: false,
      colonies: false,
      prelude: false,
      prelude2: false,
      turmoil: false,
      community: false,
      ares: false,
      moon: false,
      pathfinders: false,
      ceo: false,
      starwars: false,
      underworld: false,
      deltaProject: false,
      extras: false,
    },
    boards: [BoardName.THARSIS],
    seed: 0,
    randomFirstPlayer: false,
    clonedGamedId: undefined,
    undoOption: false,
    showTimers: false,
    fastModeOption: false,
    showVP: 'yours',
    aresExtremeVariant: false,
    politicalAgendasExtension: 'Standard',
    solarPhaseOption: false,
    removeNegativeGlobalEventsOption: false,
    modularMA: false,
    draftVariant: false,
    initialDraft: false,
    preludeDraftVariant: false,
    ceosDraftVariant: false,
    startingCorporations: 0,
    shuffleMapOption: false,
    randomMA: RandomMAOptionType.NONE,
    includeFanMA: false,
    soloTR: false,
    customCorporationsList: [],
    bannedCards: [],
    includedCards: [],
    customColoniesList: [],
    customPreludes: [],
    requiresMoonTrackCompletion: false,
    requiresVenusTrackCompletion: false,
    moonStandardProjectVariant: false,
    moonStandardProjectVariant1: false,
    altVenusBoard: false,
    escapeVelocity: undefined,
    twoCorpsVariant: false,
    customCeos: [],
    startingCeos: 0,
    startingPreludes: 0,
  };
}

describe('ApiCreateGame', () => {
  let scaffolding: RouteTestScaffolding;
  let req: MockRequest;
  let res: MockResponse;
  let apiCreateGame: ApiCreateGame;

  beforeEach(() => {
    req = new MockRequest();
    res = new MockResponse();
    scaffolding = new RouteTestScaffolding(req);
    apiCreateGame = new ApiCreateGame([{limit: 99999, perMs: 1}]);
  });

  it('no get', async () => {
    await scaffolding.get(apiCreateGame, res);
    expect(res.statusCode).eq(statusCode.notFound);
    expect(res.content).eq('Not found');
  });

  it('simple create', async () => {
    const post = scaffolding.post(apiCreateGame, res);
    const emit = Promise.resolve().then(() => {
      const newGameConfig = newGameConfigForTest();
      req.emitString(JSON.stringify(newGameConfig));
      req.emitter.emit('end');
    });
    await Promise.all(([emit, post]));
    expect(res.statusCode).eq(statusCode.ok);
    expect(res.headers.get('Content-Type')).eq('application/json');
    const model = JSON.parse(res.content) as SimpleGameModel;
    expect(model.id).is.not.undefined;
    expect(model.id.startsWith('g')).is.true;
    const game = await scaffolding.ctx.gameLoader.getGame(model.id);
    expect(game).is.not.undefined;
    expect(game!.players[0].name).eq('a');
  });

  it('red rover solo game', async () => {
    const post = scaffolding.post(apiCreateGame, res);
    const emit = Promise.resolve().then(() => {
      scaffolding.req.emitString(JSON.stringify({players: [{name: 'a player', color: 'red'}]}));
      scaffolding.req.emitter.emit('end');
    });
    await Promise.all(([emit, post]));

    expect(res.statusCode).eq(statusCode.internalServerError);
  });

  async function postConfig(config: object) {
    const post = scaffolding.post(apiCreateGame, res);
    const emit = Promise.resolve().then(() => {
      scaffolding.req.emitString(JSON.stringify(config));
      scaffolding.req.emitter.emit('end');
    });
    await Promise.all(([emit, post]));
  }

  /** Returns the game the last request created. */
  async function createdGame(): Promise<IGame> {
    expect(res.statusCode).eq(statusCode.ok);
    const model = JSON.parse(res.content) as SimpleGameModel;
    return definedOrThrow(await scaffolding.ctx.gameLoader.getGame(model.id));
  }

  // A complete create-game request for a two-player game.
  const twoPlayerConfig: NewGameConfig = {
    ...newGameConfigForTest(),
    players: [
      {name: 'a', color: 'blue', beginner: false, handicap: 0, first: true},
      {name: 'b', color: 'red', beginner: false, handicap: 0, first: false},
    ],
  };

  it('rejects a custom corporation list smaller than players × starting corporations', async () => {
    await postConfig({
      ...twoPlayerConfig,
      startingCorporations: 2,
      customCorporationsList: [CardName.CREDICOR, CardName.ECOLINE, CardName.HELION],
    });
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('at least 4 corporations');
  });

  it('accepts a custom corporation list of exactly players × starting corporations', async () => {
    await postConfig({
      ...twoPlayerConfig,
      startingCorporations: 2,
      customCorporationsList: [CardName.CREDICOR, CardName.ECOLINE, CardName.HELION, CardName.INVENTRIX],
    });
    expect(res.statusCode).eq(statusCode.ok);
  });

  it('rejects a custom prelude list smaller than players × starting preludes', async () => {
    await postConfig({
      ...twoPlayerConfig,
      startingPreludes: 4,
      customPreludes: [CardName.ALLIED_BANK, CardName.AQUIFER_TURBINES, CardName.BIOFUELS, CardName.BIOLAB, CardName.BIOSPHERE_SUPPORT, CardName.BUSINESS_EMPIRE, CardName.DOME_FARMING],
    });
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('at least 8 preludes');
  });

  it('rejects a custom CEO list smaller than players × CEOs dealt', async () => {
    await postConfig({
      ...twoPlayerConfig,
      startingCeos: 1,
      customCeos: [CardName.FLOYD, CardName.HAL9000, CardName.KAREN, CardName.GORDON, CardName.ULRICH],
    });
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('at least 6 CEOs');
  });

  const customMA = {
    milestones: ['Terraformer', 'Gardener', 'Builder', 'Mayor', 'Planner'],
    awards: ['Banker', 'Scientist', 'Thermalist', 'Miner', 'Celebrity'],
  };

  it('uses custom milestones and awards', async () => {
    await postConfig({...twoPlayerConfig, randomMA: RandomMAOptionType.MANUAL, customMA});
    expect(res.statusCode).eq(statusCode.ok);
    const model = JSON.parse(res.content) as SimpleGameModel;
    const game = await scaffolding.ctx.gameLoader.getGame(model.id);
    expect(game!.milestones.map((m) => m.name)).deep.eq(customMA.milestones);
    expect(game!.awards.map((a) => a.name)).deep.eq(customMA.awards);
  });

  it('rejects custom milestones and awards of the wrong size', async () => {
    await postConfig({...twoPlayerConfig, randomMA: RandomMAOptionType.MANUAL, customMA: {...customMA, awards: ['Banker']}});
    expect(res.statusCode).eq(statusCode.internalServerError);
    expect(res.content).contains('You must have between 3 and 8 custom awards');
  });

  it('rejects custom milestones and awards from missing expansions', async () => {
    await postConfig({
      ...twoPlayerConfig,
      expansions: {...twoPlayerConfig.expansions, turmoil: false},
      randomMA: RandomMAOptionType.MANUAL,
      customMA: {...customMA, awards: ['Banker', 'Scientist', 'Thermalist', 'Miner', 'Politician']},
    });
    expect(res.statusCode).eq(statusCode.internalServerError);
    expect(res.content).contains('Politician needs the Turmoil expansion');
  });

  async function createdEscapeVelocity(escapeVelocity: object) {
    await postConfig({...newGameConfigForTest(), escapeVelocity});
    expect(res.statusCode).eq(statusCode.ok);
    const model = JSON.parse(res.content) as SimpleGameModel;
    const game = await scaffolding.ctx.gameLoader.getGame(model.id);
    return game?.gameOptions.escapeVelocity;
  }

  it('keeps valid escape velocity options', async () => {
    const options = {
      thresholdMinutes: 35,
      bonusSectionsPerAction: 2,
      penaltyPeriodMinutes: 3,
      penaltyVPPerPeriod: 1,
    };
    expect(await createdEscapeVelocity(options)).deep.eq(options);
  });

  it('replaces invalid escape velocity options with defaults', async () => {
    expect(await createdEscapeVelocity({
      thresholdMinutes: '35',
      bonusSectionsPerAction: 'x',
      penaltyPeriodMinutes: '',
      penaltyVPPerPeriod: 1,
    })).deep.eq({
      thresholdMinutes: 35,
      bonusSectionsPerAction: 2,
      penaltyPeriodMinutes: 2,
      penaltyVPPerPeriod: 1,
    });
  });

  it('rejects negative escape velocity options', async () => {
    await postConfig({
      ...newGameConfigForTest(),
      escapeVelocity: {
        thresholdMinutes: -5,
        bonusSectionsPerAction: 2,
        penaltyPeriodMinutes: 2,
        penaltyVPPerPeriod: 1,
      },
    });
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('Escape Velocity values cannot be negative');
  });

  // Issues one create-game POST against `handler`, using fresh request/response objects,
  // reusing `scaffolding.ctx` (and therefore its ip and clock) across calls.
  function postGame(handler: ApiCreateGame, request: MockRequest, response: MockResponse, config: object = newGameConfigForTest()) {
    request.method = 'POST';
    const post = handler.processRequest(request, response, scaffolding.ctx);
    const emit = Promise.resolve().then(() => {
      request.emitString(JSON.stringify(config));
      request.emitter.emit('end');
    });
    return Promise.all([emit, post]);
  }

  it('a quota handler does not block while under its limit', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 1, perMs: 120_000}]);

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1);
    expect(res1.statusCode).not.eq(statusCode.tooManyRequests);
  });

  it('a quota handler blocks once its limit is exceeded', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 1, perMs: 120_000}]);

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1);
    expect(res1.statusCode).not.eq(statusCode.tooManyRequests);

    const req2 = new MockRequest();
    const res2 = new MockResponse();
    await postGame(apiCreateGame, req2, res2);
    expect(res2.statusCode).eq(statusCode.tooManyRequests);
    expect(res2.content).eq('Quota exceeded');
  });

  it('a rejected game does not count against the quota', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 1, perMs: 120_000}]);

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1, {...newGameConfigForTest(), boards: []});
    expect(res1.statusCode).eq(statusCode.badRequest);

    const req2 = new MockRequest();
    const res2 = new MockResponse();
    await postGame(apiCreateGame, req2, res2);
    expect(res2.statusCode).eq(statusCode.ok);
  });

  it('two quota handlers do not block while both are under their limits', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 99999, perMs: 1}, {limit: 99999, perMs: 1}]);

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1);
    expect(res1.statusCode).not.eq(statusCode.tooManyRequests);
  });

  it('two quota handlers block when the first exceeds its limit and the second does not', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 1, perMs: 120_000}, {limit: 99999, perMs: 1}]);

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1);
    expect(res1.statusCode).not.eq(statusCode.tooManyRequests);

    const req2 = new MockRequest();
    const res2 = new MockResponse();
    await postGame(apiCreateGame, req2, res2);
    expect(res2.statusCode).eq(statusCode.tooManyRequests);
    expect(res2.content).eq('Quota exceeded');
  });

  it('two quota handlers block when the first does not exceed its limit but the second does', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 99999, perMs: 1}, {limit: 1, perMs: 120_000}]);

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1);
    expect(res1.statusCode).not.eq(statusCode.tooManyRequests);

    const req2 = new MockRequest();
    const res2 = new MockResponse();
    await postGame(apiCreateGame, req2, res2);
    expect(res2.statusCode).eq(statusCode.tooManyRequests);
    expect(res2.content).eq('Quota exceeded');
  });

  it('elapsed time restores a blocked quota', async () => {
    const apiCreateGame = new ApiCreateGame([{limit: 1, perMs: 120_000}]);
    const clock = scaffolding.ctx.clock as FakeClock;

    const req1 = new MockRequest();
    const res1 = new MockResponse();
    await postGame(apiCreateGame, req1, res1);
    expect(res1.statusCode).not.eq(statusCode.tooManyRequests);

    const req2 = new MockRequest();
    const res2 = new MockResponse();
    await postGame(apiCreateGame, req2, res2);
    expect(res2.statusCode).eq(statusCode.tooManyRequests);

    clock.millis += 120_001;

    const req3 = new MockRequest();
    const res3 = new MockResponse();
    await postGame(apiCreateGame, req3, res3);
    expect(res3.statusCode).not.eq(statusCode.tooManyRequests);
  });

  it('creates a MarsBot game', async () => {
    await postConfig({...newGameConfigForTest(), automa: {enabled: true}});

    const game = await createdGame();
    expect(game.marsBot).is.not.undefined;
  });

  for (const run of [
    {automa: false, expected: statusCode.ok},
    {automa: true, expected: statusCode.badRequest},
  ] as const) {
    it('leaves Mons Insurance out of the custom corporations it counts in a MarsBot game, ' + JSON.stringify(run), async () => {
      await postConfig({
        ...newGameConfigForTest(),
        automa: {enabled: run.automa},
        customCorporationsList: [CardName.MONS_INSURANCE],
        startingCorporations: 1,
      });

      expect(res.statusCode).eq(run.expected);
    });
  }

  it('rejects MarsBot with more than one player', async () => {
    await postConfig({...twoPlayerConfig, automa: {enabled: true}});

    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('MarsBot plays against one player only');
  });

  it('ignores an automa that is not a boolean', async () => {
    await postConfig({...twoPlayerConfig, automa: {enabled: 'yes'}});

    const game = await createdGame();
    expect(game.gameOptions.automa.enabled).is.false;
    expect(game.marsBotPlayer).is.undefined;
  });

  it('rejects what MarsBot cannot play', async () => {
    await postConfig({...newGameConfigForTest(), boards: [BoardName.HELLAS], draftVariant: true, automa: {enabled: true}});

    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('MarsBot cannot play with: Hellas, Draft variant');
  });

  it('rejects an empty board list', async () => {
    await postConfig({...newGameConfigForTest(), boards: []});
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).contains('Must select at least one board');
  });

  it('login required, refuses a creator who is not logged in', async () => {
    scaffolding.ctx.requireLoginEnabled = true;
    await postConfig({...newGameConfigForTest(), experiment: {auth: true}});
    expect(res.statusCode).eq(statusCode.forbidden);
  });

  it('login required, creates the game for a logged-in creator', async () => {
    scaffolding.ctx.requireLoginEnabled = true;
    scaffolding.ctx.user = {id: 'discord:111', provider: 'discord', name: 'alice'};
    await postConfig({...newGameConfigForTest(), experiment: {auth: true}});
    expect(res.statusCode).eq(statusCode.ok);
    const model = JSON.parse(res.content) as SimpleGameModel;
    const game = await scaffolding.ctx.gameLoader.getGame(model.id);
    expect(game!.gameOptions.experiment).deep.eq({auth: true});
    expect(game!.players[0].owner).is.undefined;
  });

  it('login required, turned off for the server, creates a normal game', async () => {
    await postConfig({...newGameConfigForTest(), experiment: {auth: true}});
    expect(res.statusCode).eq(statusCode.ok);
    const model = JSON.parse(res.content) as SimpleGameModel;
    const game = await scaffolding.ctx.gameLoader.getGame(model.id);
    expect(game!.gameOptions.experiment).is.undefined;
  });

  it('login required, ignores player names and handicaps', async () => {
    scaffolding.ctx.requireLoginEnabled = true;
    scaffolding.ctx.user = {id: 'discord:111', provider: 'discord', name: 'alice'};
    const config = newGameConfigForTest();
    config.players[0].handicap = 5;
    await postConfig({...config, experiment: {auth: true}});
    expect(res.statusCode).eq(statusCode.ok);
    const model = JSON.parse(res.content) as SimpleGameModel;
    const game = await scaffolding.ctx.gameLoader.getGame(model.id);
    expect(game!.players[0].name).eq('Blue');
    expect(game!.players[0].handicap).eq(0);
  });

  it('marks a bot\'s seat, and keeps its id from the creator', async () => {
    const [person, bot] = twoPlayerConfig.players;
    await postConfig({...twoPlayerConfig, players: [person, {...bot, bot: true}], startingCorporations: 2, startingPreludes: 4});
    const game = await createdGame();
    const seats = game.players.map((player) => ({name: player.name, bot: player.bot}));
    expect(seats).to.have.deep.members([{name: 'a', bot: false}, {name: 'b', bot: true}]);
    for (const player of game.players) {
      expect(res.content.includes(player.id)).eq(!player.bot);
    }
  });

  it('refuses TFMBot in a game it cannot play', async () => {
    const [person, bot] = twoPlayerConfig.players;
    await postConfig({...twoPlayerConfig, players: [person, {...bot, bot: true}], boards: [BoardName.HOLLANDIA]});
    expect(res.statusCode).eq(statusCode.badRequest);
    expect(res.content).includes('Hollandia');
  });
});
