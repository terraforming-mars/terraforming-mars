import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Expansions} from '@/common/cards/GameModule';
import {range} from '@/common/utils/utils';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {MarsBotCorps} from '@/server/automa/corps/MarsBotCorps';

describe('MarsBotCorps', () => {
  /** Lists every corporation MarsBot can get, by asking for each index in turn. */
  function choices(humanCorp: CardName, expansions: Partial<Expansions>): Array<CardName> {
    let count = 1;
    const choose = (index: number) => MarsBotCorps.choose(humanCorp, {...DEFAULT_GAME_OPTIONS.expansions, ...expansions}, {
      next: () => 0,
      nextInt: (max) => {
        count = max;
        return index;
      },
    });
    choose(0);
    return range(count).map((index) => choose(index).name);
  }

  it('finds a corporation by name', () => {
    expect(MarsBotCorps.get(CardName.CREDICOR)?.name).eq(CardName.CREDICOR);
    expect(MarsBotCorps.get(CardName.BEGINNER_CORPORATION)).is.undefined;
  });

  it('never chooses the corporation the player has', () => {
    expect(choices(CardName.CREDICOR, {})).does.not.include(CardName.CREDICOR);
    expect(choices(CardName.HELION, {})).includes(CardName.CREDICOR);
  });

  for (const run of [
    {expansions: {}, expected: []},
    {expansions: {prelude: true}, expected: [CardName.VALLEY_TRUST]},
    {expansions: {venus: true}, expected: [CardName.VIRON, CardName.CELESTIC, CardName.MORNING_STAR_INC, CardName.APHRODITE, CardName.STORMCRAFT_INCORPORATED]},
    {expansions: {colonies: true}, expected: [CardName.VIRON, CardName.CELESTIC, CardName.ARIDOR, CardName.POSEIDON, CardName.STORMCRAFT_INCORPORATED]},
    {expansions: {turmoil: true}, expected: [CardName.SEPTUM_TRIBUS]},
  ]) {
    it(`needs an expansion for some corporations, ${JSON.stringify(run)}`, () => {
      const always = choices(CardName.HELION, {});

      expect(choices(CardName.HELION, run.expansions).filter((name) => !always.includes(name))).to.have.members(run.expected);
    });
  }
});
