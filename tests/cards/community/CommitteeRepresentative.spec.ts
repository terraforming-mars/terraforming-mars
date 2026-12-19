import {expect} from 'chai';
import {CommitteeRepresentative} from '@/server/cards/community/CommitteeRepresentative';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectParty} from '@/server/inputs/SelectParty';
import {PartyName} from '@/common/turmoil/PartyName';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('CommitteeRepresentative', () => {
  let card: CommitteeRepresentative;
  let player: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new CommitteeRepresentative();
    [game, player] = testGame(2, {expansions: {turmoil: true}});
    turmoil = Turmoil.getTurmoil(game);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(player.terraformRating).to.eq(22);

    const selectParty = cast(player.popWaitingFor(), SelectParty);
    selectParty.cb(PartyName.GREENS);
    runAllActions(game);

    expect(turmoil.getPartyByName(PartyName.GREENS).delegates.get(player)).to.eq(1);

    const orOptions = cast(player.popWaitingFor(), OrOptions);
    orOptions.options[0].cb();

    expect(game.hasBeenFunded(game.awards[0])).is.true;
    expect(player.megaCredits).to.eq(0);
  });

  it('play, all awards funded', () => {
    for (const award of game.awards.slice(0, 3)) {
      game.fundAward(player, award);
    }

    card.play(player);
    runAllActions(game);
    cast(player.popWaitingFor(), SelectParty).cb(PartyName.GREENS);
    runAllActions(game);

    expect(player.popWaitingFor()).is.undefined;
  });
});
