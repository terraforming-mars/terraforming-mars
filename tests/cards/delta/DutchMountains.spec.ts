import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';
import {Birds} from '@/server/cards/base/Birds';
import {DevelopmentCenter} from '@/server/cards/base/DevelopmentCenter';
import {DutchMountains} from '@/server/cards/delta/DutchMountains';
import {VP5_POSITION} from '@/server/delta/DeltaProjectExpansion';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectOption} from '@/server/inputs/SelectOption';
import {testGame} from '../../TestGame';
import {fakeCard, runAllActions} from '../../TestingUtils';

describe('DutchMountains', () => {
  for (const run of [
    {position: 3, canPlay: false},
    {position: 4, canPlay: true},
    {position: 5, canPlay: true},
  ]) {
    it('checks the requirement to be at step four on the Delta Track at position ' + run.position, () => {
      const [, player] = testGame(2, {expansions: {deltaProject: true}});
      player.deltaProjectData!.position = run.position;
      expect(new DutchMountains().canPlay(player)).eq(run.canPlay);
    });
  }

  it('requires 3 energy and offers the current and earlier rewards without moving', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    player.deltaProjectData!.position = 4;
    player.energy = 2;
    expect(card.canAct(player)).is.false;
    player.energy = 3;
    expect(card.canAct(player)).is.true;
    card.action(player);
    runAllActions(game);

    expect(cast(player.getWaitingFor(), OrOptions).options).has.length(4);
    player.process({type: 'or', index: 3, response: {type: 'option'}});
    expect(player.production.titanium).eq(1);
    expect(player.energy).eq(0);
    expect(player.deltaProjectData!.position).eq(4);
  });

  it('lets the player choose heat production from the Power step after passing it', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    player.deltaProjectData!.position = 4;
    player.energy = 3;
    card.action(player);
    runAllActions(game);

    player.process({type: 'or', index: 1, response: {type: 'option'}});
    player.process({type: 'or', index: 1, response: {type: 'option'}});
    expect(player.production.heat).eq(1);
    expect(player.energy).eq(0);
    expect(player.deltaProjectData!.position).eq(4);
  });

  for (const run of [
    {tag: Tag.PLANT, index: 5},
    {tag: Tag.MICROBE, index: 6},
    {tag: Tag.ANIMAL, index: 7},
  ]) {
    it('warns but still allows spending 3 energy on an ineffective ' + run.tag + ' reward', () => {
      const [game, player] = testGame(2, {expansions: {deltaProject: true}});
      const card = new DutchMountains();
      player.deltaProjectData!.position = 9;
      player.energy = 3;
      card.action(player);
      runAllActions(game);

      const options = cast(player.getWaitingFor(), OrOptions).options;
      expect(cast(options[run.index], SelectOption).warnings).deep.eq(['noEffect']);
      player.process({type: 'or', index: run.index, response: {type: 'option'}});
      expect(player.energy).eq(0);
      expect(player.getWaitingFor()).is.undefined;
    });
  }

  it('counts a wild tag toward the Plant reward', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    player.playedCards.push(fakeCard({tags: [Tag.WILD]}));
    player.deltaProjectData!.position = 6;
    player.energy = 3;
    card.action(player);
    runAllActions(game);

    const options = cast(player.getWaitingFor(), OrOptions).options;
    expect(cast(options[5], SelectOption).warnings).is.undefined;
    player.process({type: 'or', index: 5, response: {type: 'option'}});
    expect(player.plants).eq(1);
  });

  for (const run of [
    {energy: 3, expectedWarning: ['noEffect']},
    {energy: 4, expectedWarning: undefined},
  ]) {
    it('checks whether Development Center can be reused after paying from ' + run.energy + ' energy', () => {
      const [game, player] = testGame(2, {expansions: {deltaProject: true}});
      const card = new DutchMountains();
      player.playedCards.push(new DevelopmentCenter());
      player.actionsThisGeneration.add(CardName.DEVELOPMENT_CENTER);
      player.deltaProjectData!.position = 7;
      player.energy = run.energy;
      card.action(player);
      runAllActions(game);

      const options = cast(player.getWaitingFor(), OrOptions).options;
      expect(cast(options[6], SelectOption).warnings).deep.eq(run.expectedWarning);
    });
  }

  it('offers Microbe as the last of seven rewards when the player is on the Jovian step', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    const birds = new Birds();
    player.playedCards.push(birds);
    player.actionsThisGeneration.add(CardName.BIRDS);
    player.deltaProjectData!.position = 8;
    player.energy = 3;
    card.action(player);
    runAllActions(game);

    expect(cast(player.getWaitingFor(), OrOptions).options).has.length(7);
    player.process({type: 'or', index: 6, response: {type: 'option'}});
    player.process({type: 'card', cards: [CardName.BIRDS]});
    expect(birds.resourceCount).eq(1);
  });

  it('does not offer the Jovian and both VP steps but offers the animal reward', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    const birds = new Birds();
    player.playedCards.push(birds);
    player.deltaProjectData!.position = VP5_POSITION;
    player.energy = 3;
    card.action(player);
    runAllActions(game);

    const options = cast(player.getWaitingFor(), OrOptions).options;
    expect(options).has.length(8);
    expect(cast(options[7], SelectOption).warnings).is.undefined;
    player.process({type: 'or', index: 7, response: {type: 'option'}});
    expect(birds.resourceCount).eq(2);
    expect(player.deltaProjectData!.position).eq(VP5_POSITION);
  });

  it('can reuse itself via the Microbe reward while it can pay another 3 energy', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    const card = new DutchMountains();
    player.playedCards.push(card);
    player.deltaProjectData!.position = 7;
    player.energy = 6;
    const actions = player.getActions();
    const index = actions.options.findIndex((option) => option instanceof SelectCard && option.cards.includes(card));
    player.setWaitingFor(actions, () => runAllActions(game));
    player.process({type: 'or', index, response: {type: 'card', cards: [CardName.DUTCH_MOUNTAINS]}});

    const first = cast(player.getWaitingFor(), OrOptions);
    expect(cast(first.options[6], SelectOption).warnings).is.undefined;
    expect(player.energy).eq(3);
    player.process({type: 'or', index: 6, response: {type: 'option'}});
    player.process({type: 'card', cards: [CardName.DUTCH_MOUNTAINS]});
    const second = cast(player.getWaitingFor(), OrOptions);
    expect(cast(second.options[6], SelectOption).warnings).deep.eq(['noEffect']);
    player.process({type: 'or', index: 6, response: {type: 'option'}});
    expect(player.energy).eq(0);
    expect(player.getWaitingFor()).is.undefined;
    expect(player.deltaProjectData!.position).eq(7);
  });
});
