import {expect} from 'chai';
import {Phase} from '@/common/Phase';
import {MAX_OXYGEN_LEVEL, MAX_TEMPERATURE, MIN_TEMPERATURE} from '@/common/constants';
import {BoardName} from '@/common/boards/BoardName';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {Tag} from '@/common/cards/Tag';
import {TileType} from '@/common/TileType';
import {Units} from '@/common/Units';
import {cast, toName} from '@/common/utils/utils';
import {Game} from '@/server/Game';
import {IGame} from '@/server/IGame';
import {MarsBot} from '@/server/automa/MarsBot';
import {Thermalist} from '@/server/awards/Thermalist';
import {Board} from '@/server/boards/Board';
import {Space} from '@/server/boards/Space';
import {IcyImpactors} from '@/server/cards/promo/IcyImpactors';
import {Philares} from '@/server/cards/promo/Philares';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {SelectResources} from '@/server/inputs/SelectResources';
import {Hoverlord} from '@/server/milestones/Hoverlord';
import {Builder} from '@/server/milestones/Builder';
import {Gardener} from '@/server/milestones/Gardener';
import {Mayor} from '@/server/milestones/Mayor';
import {TestPlayer} from '../TestPlayer';
import {testGame} from '../TestGame';
import {maxOutOceans, runAllActions, setOxygenLevel, setTemperature, setVenusScaleLevel} from '../TestingUtils';
import {setTrack} from './FakeMarsBot';

describe('AutomaGameHooks', () => {
  let game: IGame;
  let human: TestPlayer;
  let marsBot: MarsBot;

  beforeEach(() => {
    [game, human] = testGame(1, {automa: {enabled: true}});
    marsBot = game.marsBot!;
  });

  /** Ends the human's turn, passing for the generation with `pass`. */
  function endTurn(pass: boolean): void {
    human.popWaitingFor();
    if (pass) {
      human.pass();
    }
    game.playerIsFinishedTakingActions();
  }

  function spaceWithBonus(board: Board, bonus: SpaceBonus): Space {
    return board.spaces.find((space) => space.bonus.includes(bonus))!;
  }

  /** Buys no cards in the research phase. */
  function skipResearch(): void {
    human.popWaitingFor();
    game.playerIsFinishedWithResearchPhase(human);
  }

  it('sets up both sides as in a two player game', () => {
    expect(human.terraformRating).eq(20);
    expect(marsBot.player.terraformRating).eq(20);
    expect(marsBot.actionDeck.cards).has.length(4);
    setTrack(marsBot, Tag.SPACE, 3);
    expect(marsBot.player.tags.count(Tag.SPACE, 'raw')).eq(3);
  });

  it('alternates turns until both pass', () => {
    skipResearch();
    expect(game.activePlayer).eq(human);

    endTurn(/* pass= */ false);
    expect(marsBot.actionDeck.cards).has.length(3);
    expect(game.activePlayer).eq(human);

    // MarsBot plays its last 3 cards and passes, then production leads into the next generation.
    endTurn(/* pass= */ true);
    expect(game.generation).eq(2);
    expect(game.phase).eq(Phase.RESEARCH);
    expect(marsBot.actionDeck.cards).has.length(4);
  });

  it('lets the human take actions one after another once MarsBot has passed', () => {
    skipResearch();
    marsBot.actionDeck.cards = [];
    endTurn(/* pass= */ false);
    human.popWaitingFor();
    human.actionsTakenThisRound = 2;

    human.takeAction();

    expect(human.getWaitingFor()).is.not.undefined;
    expect(human.actionsTakenThisRound).eq(2);
  });

  it('has MarsBot go first every other generation', () => {
    const cardsPlayedFirst: Array<number> = [];
    for (let generation = 1; generation <= 3; generation++) {
      skipResearch();
      cardsPlayedFirst.push(4 - marsBot.actionDeck.cards.length);
      endTurn(/* pass= */ true);
    }

    expect(cardsPlayedFirst).deep.eq([0, 1, 0]);
  });

  it('has MarsBot go first in generation 2 after a reload too', () => {
    let saved = game.serialize();
    game.save = () => saved = game.serialize();
    skipResearch();
    endTurn(/* pass= */ true);
    // MarsBot took the last turn of generation 1, so it is the active player of the save the research phase starts with.
    expect(saved.phase).eq(Phase.RESEARCH);
    expect(saved.activePlayer).eq(marsBot.player.id);
    expect(game.first).eq(marsBot.player);

    const loaded = Game.deserialize(saved).marsBot!;

    expect(loaded.playedProjectCards.map(toName)).deep.eq(marsBot.playedProjectCards.map(toName));
    expect(loaded.player.game.first).eq(loaded.player);
  });

  for (const run of [
    {floaters: 5, milestones: ['Builder'], claimed: [], expected: {floaters: 0, cards: 6}},
    {floaters: 4, milestones: ['Builder'], claimed: [], expected: {floaters: 4, cards: 5}},
    {floaters: 5, milestones: ['Hoverlord'], claimed: [], expected: {floaters: 5, cards: 5}},
    {floaters: 5, milestones: ['Hoverlord'], claimed: ['Hoverlord'], expected: {floaters: 0, cards: 6}},
    {floaters: 5, milestones: ['Hoverlord'], claimed: ['Builder', 'Gardener', 'Mayor'], expected: {floaters: 0, cards: 6}},
  ] as const) {
    it('spends 5 floaters on an extra card once Hoverlord is out of reach: ' + JSON.stringify(run), () => {
      [game] = testGame(1, {automa: {enabled: true}, expansions: {venus: true}});
      marsBot = game.marsBot!;
      const all = [new Hoverlord(), new Builder(), new Gardener(), new Mayor()];
      game.milestones = all.filter((milestone) => run.milestones.some((name) => name === milestone.name));
      for (const name of run.claimed) {
        game.claimedMilestones.push({milestone: all.find((milestone) => milestone.name === name)!, player: game.players[0]});
      }
      marsBot.addFloaters(run.floaters);

      game.marsBot!.hooks.handleResearchPhase();

      const actual = {floaters: marsBot.floaters, cards: marsBot.actionDeck.cards.length};
      expect(actual).deep.eq(run.expected);
    });
  }

  for (const run of [
    {raiser: 'marsBot', intervention: false, expected: {mc: 2, marsBotCards: 0, humanCards: 0}},
    {raiser: 'marsBot', intervention: true, expected: {mc: 0, marsBotCards: 0, humanCards: 0}},
    {raiser: 'human', intervention: false, expected: {mc: 0, marsBotCards: 0, humanCards: 1}},
  ] as const) {
    it('pays MarsBot M€ instead of the card on the Venus track: ' + JSON.stringify(run), () => {
      [game, human] = testGame(1, {automa: {enabled: true}, expansions: {venus: true}});
      marsBot = game.marsBot!;
      marsBot.bonusMcBlocked = run.intervention;
      setVenusScaleLevel(game, 6);

      game.increaseVenusScaleLevel(run.raiser === 'human' ? human : marsBot.player, 1);
      runAllActions(game);

      const actual = {mc: marsBot.megacredits, marsBotCards: marsBot.player.cardsInHand.length, humanCards: human.cardsInHand.length};
      expect(actual).deep.eq(run.expected);
    });
  }

  for (const run of [
    {automa: true, expected: true},
    {automa: false, expected: false},
  ] as const) {
    it('needs no Venus to terraform Mars with MarsBot, unlike solo: ' + JSON.stringify(run), () => {
      [game, human] = testGame(1, {automa: {enabled: run.automa}, expansions: {venus: true}});
      setTemperature(game, 8);
      setOxygenLevel(game, 14);
      maxOutOceans(human);

      expect(game.marsIsTerraformed()).eq(run.expected);
    });
  }

  // MarsBot counts its Energy track plus 5, and starts on space 0.
  for (const run of [
    {heat: 4, expected: {human: 0, marsBot: 5}},
    {heat: 5, expected: {human: 5, marsBot: 5}},
    {heat: 6, expected: {human: 5, marsBot: 0}},
  ] as const) {
    it('scores an award between the human and MarsBot, ' + JSON.stringify(run), () => {
      human.heat = run.heat;
      game.fundAward(human, new Thermalist());

      expect(human.getVictoryPoints().awards).eq(run.expected.human);
      expect(marsBot.getVictoryPoints().awards).eq(run.expected.marsBot);
    });
  }

  for (const run of [
    {prelude: false, expected: 20},
    {prelude: true, expected: 18},
  ] as const) {
    it('ends when the last generation starts, ' + JSON.stringify(run), () => {
      [game, human] = testGame(1, {automa: {enabled: true}, expansions: {prelude: run.prelude}});
      game.generation = run.expected - 1;
      skipResearch();

      endTurn(/* pass= */ true);

      expect(game.lastSoloGeneration()).eq(run.expected);
      expect(game.generation).eq(run.expected);
      expect(game.phase).eq(Phase.END);
      expect(game.gameIsOver()).is.true;
    });
  }

  it("records MarsBot's VP for each generation", () => {
    marsBot.actionDeck.cards = [];
    skipResearch();
    endTurn(/* pass= */ true);

    expect(marsBot.player.victoryPointsByGeneration).deep.eq([20]);
  });

  /** Terraforms Mars, with MarsBot out of cards and about to reach a greenery. */
  function finishTerraforming(): void {
    setTemperature(game, MAX_TEMPERATURE);
    setOxygenLevel(game, MAX_OXYGEN_LEVEL);
    maxOutOceans(human);
    marsBot.actionDeck.cards = [];
    setTrack(marsBot, Tag.PLANT, 4);
  }

  for (const run of [
    {generation: 1, expected: {whenAsked: 0, atTheEnd: 1}},
    {generation: 2, expected: {whenAsked: 1, atTheEnd: 1}},
  ] as const) {
    it('places the final greeneries in turn order, once, ' + JSON.stringify(run), () => {
      finishTerraforming();
      game.generation = run.generation;
      game.overrideFirstPlayer(run.generation === 1 ? human : marsBot.player);
      human.plants = human.plantsNeededForGreenery;
      skipResearch();

      endTurn(/* pass= */ true);
      const greeneries = () => game.board.getGreeneries(marsBot.player).length;
      const whenAsked = greeneries();
      cast(human.popWaitingFor(), OrOptions);
      game.playerIsDoneWithGame(human);

      expect({whenAsked, atTheEnd: greeneries()}).deep.eq(run.expected);
      expect(game.phase).eq(Phase.END);
      expect(game.generation).eq(run.generation);
    });
  }

  for (const run of [
    {generation: 1, expected: {phase: Phase.END, canPlaceGreenery: false}},
    {generation: 2, expected: {phase: Phase.PRODUCTION, canPlaceGreenery: true}},
  ] as const) {
    it("gives the human what MarsBot's final greenery earns them, " + JSON.stringify(run), () => {
      finishTerraforming();
      game.generation = run.generation;
      game.overrideFirstPlayer(run.generation === 1 ? human : marsBot.player);
      human.playedCards.push(new Philares());
      const [space] = game.board.getAvailableSpacesOnLand(human);
      game.simpleAddTile(human, space, {tileType: TileType.CITY});
      const [neighbor] = game.board.getAvailableSpacesOnLand(human).filter((s) => game.board.getAdjacentSpaces(s).includes(space));
      game.board.getAvailableSpacesForGreenery = (player) => player.isMarsBot ? [neighbor] : game.board.getAvailableSpacesOnLand(player);
      human.plants = human.plantsNeededForGreenery - 1;
      skipResearch();

      endTurn(/* pass= */ true);
      cast(human.getWaitingFor(), SelectResources);
      human.process({type: 'resources', units: {...Units.EMPTY, plants: 1}});

      expect(game.phase).eq(run.expected.phase);
      expect(human.getWaitingFor() instanceof OrOptions).eq(run.expected.canPlaceGreenery);
    });
  }

  it('has the human choose for the World Government when MarsBot goes first', () => {
    game.overrideFirstPlayer(marsBot.player);

    game.worldGovernmentTerraforming();

    cast(human.popWaitingFor(), OrOptions);
  });

  it("has the human place Icy Impactors' ocean when MarsBot goes first", () => {
    const card = new IcyImpactors();
    human.playedCards.push(card);
    card.resourceCount = 1;
    human.popWaitingFor();
    game.overrideFirstPlayer(marsBot.player);

    card.action(human);
    runAllActions(game);

    cast(human.popWaitingFor(), SelectSpace);
  });

  for (const run of [
    {boardName: BoardName.THARSIS, bonus: SpaceBonus.PLANT},
    {boardName: BoardName.HELLAS, bonus: SpaceBonus.OCEAN}, // Costs 6 M€
    {boardName: BoardName.VASTITAS_BOREALIS, bonus: SpaceBonus.DELEGATE}, // Asks for a party
  ] as const) {
    it("gives MarsBot's player no placement bonus, " + JSON.stringify(run), () => {
      [game] = testGame(1, {automa: {enabled: true}, boardName: run.boardName, expansions: {turmoil: true}});
      const botPlayer = game.marsBotPlayer!;

      game.addGreenery(botPlayer, spaceWithBonus(game.board, run.bonus));
      runAllActions(game);

      expect(botPlayer.getWaitingFor()).is.undefined;
      expect(botPlayer.stock.asUnits()).deep.eq(Units.EMPTY);
    });
  }

  it('lets MarsBot pay for the ocean of the South Pole on Hellas', () => {
    [game] = testGame(1, {automa: {enabled: true}, boardName: BoardName.HELLAS});
    marsBot = game.marsBot!;
    marsBot.megacredits = 6;

    game.addGreenery(marsBot.player, spaceWithBonus(game.board, SpaceBonus.OCEAN));

    expect(game.board.getOceanSpaces()).has.length(1);
  });

  for (const run of [
    {temperature: -26, oceans: 0, expected: {megacredits: 2, oceans: 0}}, // Heat production at -24
    {temperature: -2, oceans: 0, expected: {megacredits: 0, oceans: 1}}, // An ocean at 0
    {temperature: -2, oceans: 9, expected: {megacredits: 5, oceans: 9}}, // A Failed Action without an ocean left
  ] as const) {
    it('resolves the temperature bonus for MarsBot, ' + JSON.stringify(run), () => {
      setTemperature(game, run.temperature);
      maxOutOceans(human, run.oceans);
      // Oceans pay 1 M€ for each icon they cover, so leave them out.
      for (const space of game.board.spaces) {
        space.bonus = [];
      }

      marsBot.raiseTemperature(1);
      runAllActions(game);

      expect(marsBot.megacredits).eq(run.expected.megacredits);
      expect(game.board.getOceanSpaces()).has.length(run.expected.oceans);
      expect(marsBot.player.production.heat).eq(0);
      expect(marsBot.player.getWaitingFor()).is.undefined;
    });
  }

  for (const run of [
    {temperature: MIN_TEMPERATURE, expected: {temperature: -28, megacredits: 0}},
    {temperature: MAX_TEMPERATURE, expected: {temperature: MAX_TEMPERATURE, megacredits: 5}},
  ] as const) {
    it('resolves the oxygen bonus for MarsBot, a Failed Action at the maximum temperature, ' + JSON.stringify(run), () => {
      setTemperature(game, run.temperature);
      setOxygenLevel(game, 7);

      game.increaseOxygenLevel(marsBot.player, 1);

      expect(game.getTemperature()).eq(run.expected.temperature);
      expect(marsBot.megacredits).eq(run.expected.megacredits);
    });
  }

  for (const run of [
    {temperature: -26, expected: {heatProduction: 1, asksForOcean: false}},
    {temperature: -2, expected: {heatProduction: 0, asksForOcean: true}},
  ] as const) {
    it('leaves the temperature bonus of the human to them, ' + JSON.stringify(run), () => {
      setTemperature(game, run.temperature);
      human.popWaitingFor();

      game.increaseTemperature(human, 1);
      runAllActions(game);

      expect(human.production.heat).eq(run.expected.heatProduction);
      expect(human.getWaitingFor() instanceof SelectSpace).eq(run.expected.asksForOcean);
      expect(marsBot.megacredits).eq(0);
    });
  }

  it('takes no Failed Action when it is the human who cannot raise the temperature', () => {
    setTemperature(game, MAX_TEMPERATURE);
    setOxygenLevel(game, 7);

    game.increaseOxygenLevel(human, 1);

    expect(marsBot.megacredits).eq(0);
  });

  it('charges MarsBot nothing when the human covers the South Pole on Hellas', () => {
    [game, human] = testGame(1, {automa: {enabled: true}, boardName: BoardName.HELLAS});
    marsBot = game.marsBot!;
    marsBot.megacredits = 6;
    human.megaCredits = 6;

    game.addGreenery(human, spaceWithBonus(game.board, SpaceBonus.OCEAN));

    expect(marsBot.megacredits).eq(6);
  });
});
