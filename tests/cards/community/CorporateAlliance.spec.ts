import {expect} from 'chai';
import {CorporateAlliance} from '@/server/cards/community/CorporateAlliance';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {PartyName} from '@/common/turmoil/PartyName';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('CorporateAlliance', () => {
  let card: CorporateAlliance;
  let player: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new CorporateAlliance();
    [game, player] = testGame(1, {expansions: {turmoil: true}});
    turmoil = Turmoil.getTurmoil(game);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(turmoil.getPartyByName(PartyName.UNITY).delegates.get(player)).to.eq(2);
    expect(player.production.megacredits).to.eq(1);
    expect(player.production.titanium).to.eq(1);
  });
});
