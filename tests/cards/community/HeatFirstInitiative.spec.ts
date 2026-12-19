import {expect} from 'chai';
import {HeatFirstInitiative} from '@/server/cards/community/HeatFirstInitiative';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {PartyName} from '@/common/turmoil/PartyName';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('HeatFirstInitiative', () => {
  let card: HeatFirstInitiative;
  let player: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new HeatFirstInitiative();
    [game, player] = testGame(1, {expansions: {turmoil: true}});
    turmoil = Turmoil.getTurmoil(game);
  });

  it('play', () => {
    const reserve = turmoil.delegateReserve.get(player);

    card.play(player);
    runAllActions(game);

    expect(turmoil.getPartyByName(PartyName.KELVINISTS).delegates.get(player)).to.eq(2);
    expect(turmoil.delegateReserve.get(player)).to.eq(reserve - 2);
    expect(player.totalDelegatesPlaced).to.eq(2);
    expect(game.getTemperature()).to.eq(-26);
  });
});
