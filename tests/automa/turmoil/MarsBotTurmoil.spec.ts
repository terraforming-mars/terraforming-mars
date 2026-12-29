import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';
import {PartyName} from '@/common/turmoil/PartyName';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {Election} from '@/server/turmoil/globalEvents/Election';
import {Revolution} from '@/server/turmoil/globalEvents/Revolution';

describe('MarsBotTurmoil', () => {
  it('starts MarsBot on 10 TR', () => {
    const [game] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});

    expect(game.marsBotPlayer!.terraformRating).eq(10);
  });

  it('gives MarsBot the chair and 1 TR in the Turmoil phase', () => {
    const [game] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});
    const botPlayer = game.marsBotPlayer!;
    const turmoil = Turmoil.getTurmoil(game);
    // Enough to outnumber the neutral delegates, so Scientists becomes dominant.
    for (let i = 0; i < 4; i++) {
      turmoil.sendDelegateToParty(botPlayer, PartyName.SCIENTISTS, game);
    }

    turmoil.runTurmoilPhase(game);
    runAllActions(game);

    expect(turmoil.chairman).eq(botPlayer);
    expect(botPlayer.terraformRating).eq(11);
    // The leader takes the chair and the other 3 delegates return.
    expect(turmoil.delegateReserve.get(botPlayer)).eq(6);
  });

  for (const run of [
    {Event: Election, tags: {building: 10}, expected: 2},
    {Event: Revolution, tags: {earth: 4}, expected: -2},
  ] as const) {
    it('resolves ' + run.Event.name + ' by the solo rules', () => {
      const [game, player] = testGame(1, {automa: {enabled: true}, expansions: {turmoil: true}});
      player.tagsForTest = run.tags;

      const before = player.terraformRating;

      new run.Event().bespokeResolve(game);

      expect(player.terraformRating - before).eq(run.expected);
    });
  }
});
