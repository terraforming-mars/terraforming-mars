import {expect} from 'chai';
import {Banker} from '../../src/server/awards/Banker';
import {IAward} from '../../src/server/awards/IAward';
import {IGame} from '../../src/server/IGame';
import {Mayor} from '../../src/server/milestones/Mayor';
import {Resource} from '../../src/common/Resource';
import {TestPlayer} from '../TestPlayer';
import {testGame} from '../TestGame';
import {Server} from '../../src/server/models/ServerModel';
import {GlobalParameter} from '../../src/common/GlobalParameter';
import {Phase} from '../../src/common/Phase';
import {ShowVP} from '../../src/common/game/ShowVP';
import {Timer} from '../../src/common/Timer';
import {FakeClock} from '../common/FakeClock';
import {setTrack} from '../automa/FakeMarsBot';
import {Tag} from '@/common/cards/Tag';
import {BoardName} from '@/common/boards/BoardName';

describe('ServerModel', () => {
  let player: TestPlayer;
  let player2: TestPlayer;
  let game: IGame;

  function createTestGame(showVP: ShowVP) {
    [game, player, player2] = testGame(2, {showVP});
    // Claim milestone
    const milestone = new Mayor();

    game.claimedMilestones.push({
      player: player,
      milestone: milestone,
    });

    // Fund awards
    const award: IAward = new Banker();
    game.fundAward(player, award);

    // Set second player to win Banker award
    player2.production.add(Resource.MEGACREDITS, 10);

    // Our testing player will be 2nd Banker in the game
    player.production.add(Resource.MEGACREDITS, 7);
  }

  it('Should always return current player\'s VP', () => {
    createTestGame('yours');
    const response = Server.getPlayerModel(player);
    expect(response.thisPlayer.victoryPointsBreakdown.total).eq(25);
    expect(response.thisPlayer.victoryPointsBreakdown.milestones).eq(5);
    expect(response.players[0].victoryPointsBreakdown.total).eq(25);
    expect(response.players[1].victoryPointsBreakdown.total).eq(0);
  });

  it('Should return all players\' VP', () => {
    createTestGame('all');
    const response = Server.getPlayerModel(player);
    expect(response.thisPlayer.victoryPointsBreakdown.total).eq(25);
    expect(response.players[0].victoryPointsBreakdown.total).eq(25);
    expect(response.players[0].victoryPointsBreakdown.milestones).eq(5);
    expect(response.players[1].victoryPointsBreakdown.total).eq(25);
    expect(response.players[1].victoryPointsBreakdown.awards).eq(5);
  });

  it('Should hide VP for every player, including the current one, when showVP is none', () => {
    createTestGame('none');
    const response = Server.getPlayerModel(player);
    expect(response.thisPlayer.victoryPointsBreakdown.total).eq(0);
    expect(response.players[0].victoryPointsBreakdown.total).eq(0);
    expect(response.players[1].victoryPointsBreakdown.total).eq(0);
  });

  it('Should show another player\'s Escape Velocity penalty while their VP is hidden', () => {
    [game, player, player2] = testGame(2, {
      showVP: 'yours',
      escapeVelocity: {thresholdMinutes: 3, bonusSectionsPerAction: 0, penaltyPeriodMinutes: 1, penaltyVPPerPeriod: 1},
    });
    Reflect.set(Timer, 'lastStoppedAt', 0);
    const clock = new FakeClock();
    player2.timer = Timer.newInstance(clock);
    player2.timer.enable();
    player2.timer.start();
    clock.millis = 5 * 60 * 1000;

    const other = Server.getPlayerModel(player).players[1];
    expect(other.victoryPointsBreakdown.escapeVelocity).eq(-2);
    expect(other.victoryPointsBreakdown.total).eq(0);
  });

  it('Should return VP for every player at game end when showVP is none', () => {
    createTestGame('none');
    game.phase = Phase.END;
    const response = Server.getPlayerModel(player);
    expect(response.thisPlayer.victoryPointsBreakdown.total).eq(25);
    expect(response.players[1].victoryPointsBreakdown.total).eq(25);
  });

  it('Should hide all players\' VP when spectator', () => {
    createTestGame('yours');
    const response = Server.getSpectatorModel(game);
    expect(response.players[0].victoryPointsBreakdown.total).eq(0);
    expect(response.players[1].victoryPointsBreakdown.total).eq(0);
  });

  it('Should include globalParameterSteps at game end', () => {
    createTestGame('yours');
    // Simulate players contributing to global parameters
    player.globalParameterSteps[GlobalParameter.TEMPERATURE] = 5;
    player.globalParameterSteps[GlobalParameter.OXYGEN] = 3;
    player.globalParameterSteps[GlobalParameter.OCEANS] = 2;

    player2.globalParameterSteps[GlobalParameter.TEMPERATURE] = 2;
    player2.globalParameterSteps[GlobalParameter.OXYGEN] = 6;

    game.phase = Phase.END;

    const response = Server.getPlayerModel(player);

    // Current player should always see their globalParameterSteps
    expect(response.thisPlayer.globalParameterSteps[GlobalParameter.TEMPERATURE]).eq(5);
    expect(response.thisPlayer.globalParameterSteps[GlobalParameter.OXYGEN]).eq(3);
    expect(response.thisPlayer.globalParameterSteps[GlobalParameter.OCEANS]).eq(2);

    // Other players' globalParameterSteps should be visible at game end
    const otherPlayer = response.players.find((p) => p.id === player2.id);
    expect(otherPlayer).is.not.undefined;
    expect(otherPlayer!.globalParameterSteps[GlobalParameter.TEMPERATURE]).eq(2);
    expect(otherPlayer!.globalParameterSteps[GlobalParameter.OXYGEN]).eq(6);
  });

  it('Should not include globalParameterSteps during game', () => {
    createTestGame('yours');
    player.globalParameterSteps[GlobalParameter.TEMPERATURE] = 5;
    player2.globalParameterSteps[GlobalParameter.OXYGEN] = 3;

    game.phase = Phase.ACTION;

    const response = Server.getPlayerModel(player);

    // Current player should see their own steps
    expect(response.thisPlayer.globalParameterSteps[GlobalParameter.TEMPERATURE]).eq(5);

    // Other players' steps should be empty during game (player id is undefined during game)
    const otherPlayer = response.players.find((p) => p.color === player2.color && p.name === player2.name);
    expect(otherPlayer).is.not.undefined;
    expect(Object.keys(otherPlayer!.globalParameterSteps).length).eq(0);
  });

  it('Should include globalParameterSteps when showVP is all', () => {
    createTestGame('all');
    player.globalParameterSteps[GlobalParameter.TEMPERATURE] = 4;
    player2.globalParameterSteps[GlobalParameter.OXYGEN] = 7;

    game.phase = Phase.ACTION;

    const response = Server.getPlayerModel(player);

    // With showVP all, all players' steps should be visible
    expect(response.thisPlayer.globalParameterSteps[GlobalParameter.TEMPERATURE]).eq(4);

    const otherPlayer = response.players.find((p) => p.color === player2.color && p.name === player2.name);
    expect(otherPlayer).is.not.undefined;
    expect(otherPlayer!.globalParameterSteps[GlobalParameter.OXYGEN]).eq(7);
  });

  it('reports the sizes of the decks in the game', () => {
    [game] = testGame(2, {expansions: {prelude: true, turmoil: true}});
    game.preludeDeck.discardPile.push(...game.preludeDeck.drawPile.splice(0, 1));

    const model = Server.getGameModel(game).otherDeckSizes;

    expect(model.corporations).deep.eq({drawPile: game.corporationDeck.drawPile.length, discardPile: 0});
    expect(model.preludes).deep.eq({drawPile: game.preludeDeck.drawPile.length, discardPile: 1});
    expect(model.ceos).is.undefined;
    expect(model.globalEvents).deep.eq({drawPile: 29, discardPile: 0});
  });

  it('sends MarsBot after the other players', () => {
    [game, player] = testGame(1, {automa: {enabled: true}, showVP: 'all'});
    const marsBot = game.marsBot!;
    marsBot.megacredits = 17;
    setTrack(marsBot, Tag.SPACE, 3);
    const spaceTrack = marsBot.marsBotBoard.tracks[marsBot.marsBotBoard.tagToTrack[Tag.SPACE]!];

    for (const model of [Server.getPlayerModel(player), Server.getSpectatorModel(game)]) {
      expect(model.players.map((p) => p.color)).deep.eq([player.color, 'bronze']);
      const marsBotPlayer = model.players[1];
      expect(marsBotPlayer.megacredits).eq(17);
      expect(marsBotPlayer.marsBot!.tracks).deep.includes({tags: spaceTrack.definition.tags, position: 3, layout: spaceTrack.definition.layout});
      expect(marsBotPlayer.marsBot!.actionDeckSize).eq(4);
      expect(marsBotPlayer.marsBot!.bonusDeckSize).eq(marsBot.bonusDeck.drawPile.length);
      // In generation 1 of 20, 8 M€ are worth 1 VP.
      expect(marsBotPlayer.marsBot!.mcPerVP).eq(8);
    }
  });

  for (const run of [
    {showVP: 'all', phase: Phase.ACTION, expected: {total: 22, vpByGeneration: [20]}},
    {showVP: 'yours', phase: Phase.ACTION, expected: {total: 22, vpByGeneration: [20]}},
    {showVP: 'none', phase: Phase.ACTION, expected: {total: 0, vpByGeneration: []}},
    {showVP: 'none', phase: Phase.END, expected: {total: 22, vpByGeneration: [20]}},
  ] as const) {
    it("sends MarsBot's VP " + JSON.stringify(run), () => {
      [game, player] = testGame(1, {automa: {enabled: true}, showVP: run.showVP});
      const marsBot = game.marsBot!;
      marsBot.megacredits = 17; // 2 VP
      marsBot.player.victoryPointsByGeneration = [20];
      game.phase = run.phase;

      for (const model of [Server.getPlayerModel(player), Server.getSpectatorModel(game)]) {
        const {victoryPointsBreakdown, victoryPointsByGeneration} = model.players[1];
        expect({total: victoryPointsBreakdown.total, vpByGeneration: victoryPointsByGeneration}).deep.eq(run.expected);
      }
    });
  }

  it('sends MarsBot\'s milestone and award scores', () => {
    [game, player] = testGame(1, {automa: {enabled: true}});
    setTrack(game.marsBot!, Tag.BUILDING, 8);

    const {milestones, awards} = Server.getPlayerModel(player).game;

    expect(milestones.find((m) => m.name === 'Builder')!.scores).deep.eq([
      {color: player.color, score: 0, claimable: false},
      {color: 'bronze', score: 8, claimable: true},
    ]);
    expect(awards.find((a) => a.name === 'Banker')!.scores).deep.eq([
      {color: player.color, score: 0},
      {color: 'bronze', score: 8},
    ]);
  });

  for (const run of [
    {milestone: 'Planner', boardName: BoardName.THARSIS, expected: 3},
    {milestone: 'Tactician', boardName: BoardName.HELLAS, expected: 20},
    {milestone: 'Ecologist', boardName: BoardName.ELYSIUM, expected: 5},
    {milestone: 'Farmer', boardName: BoardName.VASTITAS_BOREALIS, expected: 5},
  ] as const) {
    it('sends MarsBot\'s progress by its own rule ' + JSON.stringify(run), () => {
      [game, player] = testGame(1, {automa: {enabled: true}, boardName: run.boardName});
      const marsBot = game.marsBot!;
      marsBot.megacredits = 20;
      marsBot.marsBotBoard.tracks.forEach((track) => track.position = 3);
      setTrack(marsBot, Tag.PLANT, 5);

      const {milestones} = Server.getPlayerModel(player).game;

      expect(milestones.find((m) => m.name === run.milestone)!.scores[1].score).eq(run.expected);
    });
  }
});
