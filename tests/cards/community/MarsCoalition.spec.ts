import {expect} from 'chai';
import {MarsCoalition} from '@/server/cards/community/MarsCoalition';
import {Game} from '@/server/Game';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {PartyHooks} from '@/server/turmoil/parties/PartyHooks';
import {TurmoilHandler} from '@/server/turmoil/TurmoilHandler';
import {PartyName} from '@/common/turmoil/PartyName';
import {Phase} from '@/common/Phase';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions, setRulingParty} from '../../TestingUtils';

describe('MarsCoalition', () => {
  let card: MarsCoalition;
  let player: TestPlayer;
  let player2: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new MarsCoalition();
    [game, player, player2] = testGame(2, {expansions: {turmoil: true}});
    turmoil = Turmoil.getTurmoil(game);
    game.phase = Phase.ACTION;
    setRulingParty(game, PartyName.GREENS);
    player.playCorporationCard(card);
  });

  function makeDominant(partyName: PartyName, delegates: number = 3) {
    for (let i = 0; i < delegates; i++) {
      turmoil.sendDelegateToParty(player2, partyName, game);
    }
  }

  it('action', () => {
    expect(card.canAct(player)).is.true;

    card.action(player);
    runAllActions(game);
    player.popWaitingFor();

    expect(card.canAct(player)).is.true;
  });

  it('Uses the dominant party policy', () => {
    makeDominant(PartyName.MARS);

    expect(PartyHooks.shouldApplyPolicy(player, PartyName.MARS, 'mp01')).is.true;
    expect(PartyHooks.shouldApplyPolicy(player2, PartyName.MARS, 'mp01')).is.false;
  });

  it('No extra policy when the dominant party rules', () => {
    makeDominant(PartyName.GREENS);

    expect(turmoil.marsCoalitionPolicy(player)).is.undefined;
  });

  it('Ignores Reds', () => {
    makeDominant(PartyName.REDS);

    expect(PartyHooks.shouldApplyPolicy(player, PartyName.REDS, 'rp01')).is.false;
  });

  it('Offers the dominant party policy action', () => {
    makeDominant(PartyName.SCIENTISTS);
    player.megaCredits = 10;

    expect(TurmoilHandler.partyActions(player)).has.lengthOf(1);
    expect(TurmoilHandler.partyActions(player2)).has.lengthOf(0);
  });

  it('Starts and ends per-player policy effects', () => {
    makeDominant(PartyName.UNITY);

    expect(player.getTitaniumValue()).to.eq(4);
    expect(player2.getTitaniumValue()).to.eq(3);

    makeDominant(PartyName.KELVINISTS, 4);

    expect(player.getTitaniumValue()).to.eq(3);
  });

  it('Keeps the Scientists policy when the dominant Scientists becomes ruling', () => {
    const scientists = turmoil.getPartyByName(PartyName.SCIENTISTS);
    turmoil.politicalAgendasData.agendas.set(PartyName.SCIENTISTS, {bonusId: scientists.bonuses[0].id, policyId: 'sp04'});
    makeDominant(PartyName.SCIENTISTS);

    expect(player.hasTurmoilScienceTagBonus).is.true;

    game.phase = Phase.SOLAR;
    turmoil.runTurmoilPhase(game);
    runAllActions(game);

    expect(turmoil.rulingParty.name).to.eq(PartyName.SCIENTISTS);
    expect(player2.hasTurmoilScienceTagBonus).is.true;
    expect(player.hasTurmoilScienceTagBonus).is.true;
  });

  it('Does not restart the policy after a reload', () => {
    makeDominant(PartyName.UNITY);

    expect(player.getTitaniumValue()).to.eq(4);

    const reloaded = Game.deserialize(game.serialize());
    const reloadedPlayer = reloaded.getPlayerById(player.id);
    Turmoil.getTurmoil(reloaded).sendDelegateToParty(reloaded.getPlayerById(player2.id), PartyName.UNITY, reloaded);

    expect(reloadedPlayer.getTitaniumValue()).to.eq(4);
  });
});
