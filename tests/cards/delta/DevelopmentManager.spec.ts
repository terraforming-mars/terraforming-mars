import {expect} from 'chai';
import {Resource} from '@/common/Resource';
import {Tag} from '@/common/cards/Tag';
import {DeltaProject} from '@/server/cards/delta/DeltaProject';
import {DevelopmentManager} from '@/server/cards/delta/DevelopmentManager';
import {DutchMountains} from '@/server/cards/delta/DutchMountains';
import {SocialHeating} from '@/server/cards/delta/SocialHeating';
import {testGame} from '../../TestGame';
import {fakeCard, runAllActions} from '../../TestingUtils';

describe('DevelopmentManager', () => {
  for (const run of [
    {amount: 1, expected: 0},
    {amount: 2, expected: 2},
    {amount: 4, expected: 2},
  ]) {
    it('gains ' + run.expected + ' M€ for +' + run.amount + ' energy production', () => {
      const [, player] = testGame(2);
      player.playedCards.push(new DevelopmentManager());
      player.production.add(Resource.ENERGY, run.amount);
      expect(player.megaCredits).eq(run.expected);
    });
  }

  it('does not combine separate one-step increases', () => {
    const [, player] = testGame(2);
    player.playedCards.push(new DevelopmentManager());
    player.production.add(Resource.HEAT, 1);
    player.production.add(Resource.HEAT, 1);
    expect(player.megaCredits).eq(0);
  });

  it('pays for each qualifying production increase even during another player\'s turn', () => {
    const [game, player, opponent] = testGame(2);
    player.playedCards.push(new DevelopmentManager());
    game.activePlayer = opponent;
    opponent.production.add(Resource.STEEL, 2);
    expect(player.megaCredits).eq(0);
    player.production.add(Resource.STEEL, 2);
    player.production.add(Resource.PLANTS, 3);
    expect(player.megaCredits).eq(4);
  });

  for (const run of [
    {start: 3, steps: 1, expected: 0},
    {start: 2, steps: 2, expected: 2},
    {start: 1, steps: 3, expected: 2},
    {start: 2, steps: 1, expected: 2},
    {start: 1, steps: 2, expected: 4},
  ]) {
    it('gains ' + run.expected + ' M€ advancing from step ' + run.start + ' to ' + (run.start + run.steps), () => {
      const [game, player] = testGame(2, {expansions: {deltaProject: true}});
      player.playedCards.push(new DevelopmentManager(), fakeCard({tags: [Tag.BUILDING, Tag.POWER, Tag.SPACE]}));
      player.deltaProjectData!.position = run.start;
      player.energy = run.steps;

      player.defer(new DeltaProject().action(player));
      runAllActions(game);
      player.process({type: 'deltaProject', amount: run.steps});
      expect(player.megaCredits).eq(run.expected);
    });
  }

  it('pays for the Earth reward from Dutch Mountains without triggering movement', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    player.playedCards.push(card, new DevelopmentManager(), new SocialHeating());
    player.deltaProjectData!.position = 4;
    player.energy = 3;
    card.action(player);
    runAllActions(game);
    player.process({type: 'or', index: 2, response: {type: 'option'}});
    expect(player.production.megacredits).eq(2);
    expect(player.megaCredits).eq(2);
    expect(player.heat).eq(0);
  });
});
