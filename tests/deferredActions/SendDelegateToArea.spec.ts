import {expect} from 'chai';
import {PartyName} from '../../src/common/turmoil/PartyName';
import {cast} from '../../src/common/utils/utils';
import {SendDelegateToArea} from '../../src/server/deferredActions/SendDelegateToArea';
import {SelectParty} from '../../src/server/inputs/SelectParty';
import {Turmoil} from '../../src/server/turmoil/Turmoil';
import {testGame} from '../TestGame';

describe('SendDelegateToArea', () => {
  for (const run of [
    {reserve: 0, expected: 0},
    {reserve: 1, expected: 1},
    {reserve: 2, expected: 2},
  ] as const) {
    it('sends no more delegates than the reserve holds ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {expansions: {turmoil: true}});
      const turmoil = Turmoil.getTurmoil(game);
      while (turmoil.delegateReserve.get(player) > run.reserve) {
        turmoil.delegateReserve.remove(player);
      }

      const input = new SendDelegateToArea(player, undefined, {count: 2}).execute();
      if (input !== undefined) {
        cast(input, SelectParty).cb(PartyName.GREENS);
      }

      expect(player.totalDelegatesPlaced).eq(run.expected);
    });
  }
});
