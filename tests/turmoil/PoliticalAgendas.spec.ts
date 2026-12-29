import {expect} from 'chai';
import {IPlayer} from '../../src/server/IPlayer';
import {PartyName} from '../../src/common/turmoil/PartyName';
import {Game} from '../../src/server/Game';
import {runAllActions} from '../TestingUtils';
import {TestPlayer} from '../TestPlayer';
import {PoliticalAgendas} from '../../src/server/turmoil/PoliticalAgendas';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {cast} from '@/common/utils/utils';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {SeededRandom} from '@/common/utils/Random';

describe('PoliticalAgendas', () => {
  let player1: TestPlayer;
  let player2: TestPlayer;
  let randomElement: typeof PoliticalAgendas.randomElement;

  beforeEach(() => {
    player1 = TestPlayer.BLUE.newPlayer();
    player2 = TestPlayer.RED.newPlayer();
    randomElement = PoliticalAgendas.randomElement;
  });

  afterEach(() => {
    PoliticalAgendas.randomElement = randomElement;
  });

  const deserialized = [
    false,
    true,
  ];

  deserialized.forEach((deserialize) => {
    const suffix = deserialize ? ', but deserialized' : '';
    it('Standard' + suffix, () => {
      let game = Game.newInstance('gameid', [player1, player2], player1.id, 'spectatorid', {expansions: {...DEFAULT_EXPANSIONS, turmoil: true}, politicalAgendasExtension: 'Standard'});
      if (deserialize) {
        game = Game.deserialize(game.serialize());
      }
      const turmoil = game.turmoil!;

      expect(PoliticalAgendas.currentAgenda(turmoil).bonusId).eq('gb01');
      expect(PoliticalAgendas.currentAgenda(turmoil).policyId).eq('gp01');

      const newParty = turmoil.getPartyByName(PartyName.KELVINISTS);
      turmoil.rulingParty = newParty;
      turmoil.chairman = player2;
      PoliticalAgendas.setNextAgenda(turmoil, game);
      runAllActions(game);

      expect(PoliticalAgendas.currentAgenda(turmoil).bonusId).eq('kb01');
      expect(PoliticalAgendas.currentAgenda(turmoil).policyId).eq('kp01');
    });

    it('Chairman mode, human chairperson' + suffix, () => {
      // For the neutral chairman to always pick the second item in the list.
      PoliticalAgendas.randomElement = (list) => list[1];

      let game = Game.newInstance('gameid', [player1, player2], player1.id, 'spectatorid', {expansions: {...DEFAULT_EXPANSIONS, turmoil: true}, politicalAgendasExtension: 'Chairman'});
      let newPlayer2: IPlayer = player2;
      if (deserialize) {
        game = Game.deserialize(game.serialize());
        // Get a new copy of player2 who will have a different set of waitingFor.
        newPlayer2 = game.getPlayerById(player2.id);
      }
      const turmoil = game.turmoil!;

      expect(PoliticalAgendas.currentAgenda(turmoil)).deep.eq({bonusId: 'gb02', policyId: 'gp02'});

      const newParty = turmoil.getPartyByName(PartyName.KELVINISTS);
      turmoil.rulingParty = newParty;
      turmoil.chairman = newPlayer2;

      PoliticalAgendas.setNextAgenda(turmoil, game);
      runAllActions(game);

      // The new ruling party is lined up.
      expect(PoliticalAgendas.currentAgenda(turmoil)).deep.eq({bonusId: 'kb02', policyId: 'kp02'});

      const waitingFor = cast(newPlayer2.getWaitingFor(), OrOptions);
      const bonusOptions = cast(waitingFor.options[0], OrOptions);
      bonusOptions.options[0].cb();

      expect(PoliticalAgendas.currentAgenda(turmoil)).deep.eq({bonusId: 'kb01', policyId: 'kp02'});

      // In the real world only one of these two is selectable, but to keep the test simple, invoke both.
      const policyOptions = cast(waitingFor.options[1], OrOptions);
      policyOptions.options[3].cb();

      expect(PoliticalAgendas.currentAgenda(turmoil)).deep.eq({bonusId: 'kb01', policyId: 'kp04'});
    });

    it('Chairman mode, neutral chairperson' + suffix, () => {
      // For the neutral chairperson to always pick the second item.
      PoliticalAgendas.randomElement = <T>(list: ReadonlyArray<T>): T => list[1];

      let game = Game.newInstance('gameid', [player1, player2], player1.id, 'spectatorid', {expansions: {...DEFAULT_EXPANSIONS, turmoil: true}, politicalAgendasExtension: 'Chairman'});
      if (deserialize) {
        game = Game.deserialize(game.serialize());
      }
      const turmoil = game.turmoil!;

      expect(PoliticalAgendas.currentAgenda(turmoil).bonusId).eq('gb02');
      expect(PoliticalAgendas.currentAgenda(turmoil).policyId).eq('gp02');

      const newParty = turmoil.getPartyByName(PartyName.KELVINISTS);
      turmoil.rulingParty = newParty;
      turmoil.chairman = 'NEUTRAL';
      PoliticalAgendas.setNextAgenda(turmoil, game);
      runAllActions(game);

      expect(PoliticalAgendas.currentAgenda(turmoil).bonusId).eq('kb02');
      expect(PoliticalAgendas.currentAgenda(turmoil).policyId).eq('kp02');
    });
  });

  it('Mars First serialization test', () => {
    let game = Game.newInstance('gameid', [player1, player2], player1.id, 'spectatorid', {expansions: {...DEFAULT_EXPANSIONS, turmoil: true}, politicalAgendasExtension: 'Standard'});
    let turmoil = game.turmoil!;
    const marsFirst = turmoil.getPartyByName(PartyName.MARS);
    turmoil.rulingParty = marsFirst;
    turmoil.chairman = player2;
    PoliticalAgendas.setNextAgenda(turmoil, game);
    runAllActions(game);

    expect(PoliticalAgendas.currentAgenda(turmoil).policyId).eq('mp01');

    game = Game.deserialize(game.serialize());
    turmoil = game.turmoil!;

    expect(PoliticalAgendas.currentAgenda(turmoil).bonusId).eq('mb01');
    expect(PoliticalAgendas.currentAgenda(turmoil).policyId).eq('mp01');
  });

  it('Random agendas are the same for the same seed', () => {
    const newGame = () => Game.newInstance(
      'gameid', [player1, player2], player1.id, 'spectatorid',
      {expansions: {...DEFAULT_EXPANSIONS, turmoil: true}, politicalAgendasExtension: 'Random'},
      new SeededRandom(0.5));

    expect(newGame().turmoil?.politicalAgendasData).deep.eq(newGame().turmoil?.politicalAgendasData);
  });
});
