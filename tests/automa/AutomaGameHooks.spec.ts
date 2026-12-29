import {expect} from 'chai';
import {Phase} from '@/common/Phase';
import {Tag} from '@/common/cards/Tag';
import {toName} from '@/common/utils/utils';
import {Game} from '@/server/Game';
import {IGame} from '@/server/IGame';
import {MarsBot} from '@/server/automa/MarsBot';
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
    expect(marsBot.hooks.getFirstPlayerForActionPhase()).eq(marsBot.player);

    const loaded = Game.deserialize(saved).marsBot!;

    expect(loaded.playedProjectCards.map(toName)).deep.eq(marsBot.playedProjectCards.map(toName));
    expect(loaded.hooks.getFirstPlayerForActionPhase()).eq(loaded.player);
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
});
