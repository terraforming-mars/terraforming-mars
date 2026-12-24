import {expect} from 'chai';
import {IntellectualistMovement} from '@/server/cards/community/IntellectualistMovement';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {PartyName} from '@/common/turmoil/PartyName';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('IntellectualistMovement', () => {
  let card: IntellectualistMovement;
  let player: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new IntellectualistMovement();
    [game, player] = testGame(1, {expansions: {turmoil: true}});
    turmoil = Turmoil.getTurmoil(game);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(turmoil.getPartyByName(PartyName.SCIENTISTS).delegates.get(player)).to.eq(2);
    expect(player.cardsInHand).has.lengthOf(3);
  });
});
