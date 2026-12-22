import {expect} from 'chai';
import {Tag} from '@/common/cards/Tag';
import {Phase} from '@/common/Phase';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {DynamicOceanBarrier} from '@/server/cards/delta/DynamicOceanBarrier';
import {DeltaProjectExpansion, MAX_TRACK_POSITION, VP2_POSITION} from '@/server/delta/DeltaProjectExpansion';
import {OrOptions} from '@/server/inputs/OrOptions';
import {testGame} from '../../TestGame';
import {fakeCard, runAllActions} from '../../TestingUtils';

describe('DynamicOceanBarrier', () => {
  for (const run of [
    {
      name: 'offers a free move at zero energy', position: 0, tags: [], energy: 0,
      expected: {advanceTitle: 'for free', position: 1, energy: 0},
    },
    {
      name: 'prefers a free move when energy is available', position: 0, tags: [], energy: 1,
      expected: {advanceTitle: 'for free', position: 1, energy: 1},
    },
    {
      name: 'offers a paid waiver with a missing tag', position: 1, tags: [], energy: 1,
      expected: {advanceTitle: 'Spend 1 energy', position: 2, energy: 0},
    },
    {
      name: 'combines a wild tag and a paid waiver', position: 2, tags: [Tag.WILD], energy: 1,
      expected: {advanceTitle: 'Spend 1 energy', position: 3, energy: 0},
    },
    {
      name: 'offers no move without energy for a waiver', position: 1, tags: [], energy: 0,
      expected: {advanceTitle: undefined, position: 1, energy: 0},
    },
    {
      name: 'offers no move when two tags are missing', position: 2, tags: [], energy: 1,
      expected: {advanceTitle: undefined, position: 2, energy: 1},
    },
    {
      name: 'offers no move at the end of the track', position: MAX_TRACK_POSITION, tags: [], energy: 1,
      expected: {advanceTitle: undefined, position: MAX_TRACK_POSITION, energy: 1},
    },
  ]) {
    it(run.name, () => {
      const [game, player] = testGame(2, {expansions: {deltaProject: true}});
      player.playedCards.push(new DynamicOceanBarrier(), fakeCard({tags: run.tags}));
      player.deltaProjectData!.position = run.position;
      player.energy = run.energy;

      game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
      runAllActions(game);

      if (run.expected.advanceTitle === undefined) {
        expect(player.getWaitingFor()).is.undefined;
      } else {
        const input = cast(player.getWaitingFor(), OrOptions);
        expect(input.options.map((option) => option.buttonLabel)).deep.eq(['Advance', 'Skip']);
        expect(input.options[0].title).includes(run.expected.advanceTitle);
        player.process({type: 'or', index: 0, response: {type: 'option'}});
      }
      expect(player.deltaProjectData!.position).eq(run.expected.position);
      expect(player.energy).eq(run.expected.energy);
    });
  }

  it('can skip a paid move without spending energy', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    player.playedCards.push(new DynamicOceanBarrier());
    player.deltaProjectData!.position = 1;
    player.energy = 1;

    game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
    runAllActions(game);
    player.process({type: 'or', index: 1, response: {type: 'option'}});
    expect(player.deltaProjectData!.position).eq(1);
    expect(player.energy).eq(1);
  });

  it('resolves a destination reward after spending energy to waive an earlier tag', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    player.playedCards.push(new DynamicOceanBarrier(), fakeCard({tags: [Tag.EARTH]}));
    player.deltaProjectData!.position = 2;
    player.energy = 2;

    game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
    runAllActions(game);
    player.process({type: 'or', index: 0, response: {type: 'option'}});
    expect(player.deltaProjectData!.position).eq(3);
    expect(player.production.megacredits).eq(2);
    expect(player.energy).eq(1);
    player.playedCards.push(fakeCard({tags: [Tag.SPACE]}));
    expect(DeltaProjectExpansion.canAdvance(player, 1)).is.false;
  });

  it('ignores an ocean placed by an opponent', () => {
    const [game, player, opponent] = testGame(2, {expansions: {deltaProject: true}});
    player.playedCards.push(new DynamicOceanBarrier());
    game.addOcean(opponent, game.board.getAvailableSpacesForOcean(opponent)[0]);
    runAllActions(game);
    expect(player.getWaitingFor()).is.undefined;
  });

  it('ignores an ocean placed by the World Government', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true}});
    player.playedCards.push(new DynamicOceanBarrier());
    game.phase = Phase.SOLAR;
    game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
    runAllActions(game);
    expect(player.getWaitingFor()).is.undefined;
  });

  it('ignores an ocean upgrade', () => {
    const [game, player] = testGame(2, {expansions: {deltaProject: true, ares: true}});
    player.playedCards.push(new DynamicOceanBarrier());
    const space = game.board.getAvailableSpacesForOcean(player)[0];
    space.tile = {tileType: TileType.OCEAN};
    game.addTile(player, space, {tileType: TileType.OCEAN_FARM});
    runAllActions(game);
    expect(player.getWaitingFor()).is.undefined;
  });

  it('does not offer a move onto an occupied VP spot even with a wild tag and energy', () => {
    const [game, player, opponent] = testGame(2, {expansions: {deltaProject: true}});
    player.playedCards.push(new DynamicOceanBarrier(), fakeCard({
      tags: [Tag.POWER, Tag.EARTH, Tag.SPACE, Tag.SCIENCE, Tag.PLANT, Tag.MICROBE, Tag.JOVIAN, Tag.WILD],
    }));
    player.deltaProjectData!.position = VP2_POSITION - 1;
    opponent.deltaProjectData!.position = VP2_POSITION;
    player.energy = 1;

    game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
    runAllActions(game);
    expect(player.getWaitingFor()).is.undefined;
  });
});
