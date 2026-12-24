import {expect} from 'chai';
import {PreservationistCampaign} from '@/server/cards/community/PreservationistCampaign';
import {IGame} from '@/server/IGame';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {PartyName} from '@/common/turmoil/PartyName';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('PreservationistCampaign', () => {
  let card: PreservationistCampaign;
  let player: TestPlayer;
  let game: IGame;
  let turmoil: Turmoil;

  beforeEach(() => {
    card = new PreservationistCampaign();
    [game, player] = testGame(1, {expansions: {turmoil: true}});
    turmoil = Turmoil.getTurmoil(game);
  });

  it('play', () => {
    card.play(player);
    runAllActions(game);

    expect(turmoil.getPartyByName(PartyName.REDS).delegates.get(player)).to.eq(2);
    expect(player.terraformRating).to.eq(13);
    expect(player.megaCredits).to.eq(18);
  });
});
