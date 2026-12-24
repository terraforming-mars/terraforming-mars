import {expect} from 'chai';
import {Bushes} from '../../../src/server/cards/base/Bushes';
import {EcologyResearch} from '../../../src/server/cards/colonies/EcologyResearch';
import {AsteroidStandardProject} from '../../../src/server/cards/base/standardProjects/AsteroidStandardProject';
import {CityStandardProject} from '../../../src/server/cards/base/standardProjects/CityStandardProject';
import {GreeneryStandardProject} from '../../../src/server/cards/base/standardProjects/GreeneryStandardProject';
import {CrediCor} from '../../../src/server/cards/corporation/CrediCor';
import {IGame} from '../../../src/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {cast} from '@/common/utils/utils';

describe('CrediCor', () => {
  let card: CrediCor;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new CrediCor();
    [game, player] = testGame(2);
  });

  it('Should play', () => {
    cast(card.play(player), undefined);
    player.playedCards.push(card);
    card.onStandardProject(player, new AsteroidStandardProject());
    card.onStandardProject(player, new CityStandardProject());
    card.onStandardProject(player, new GreeneryStandardProject());
    expect(player.megaCredits).to.eq(8);
  });

  it('Runs onCardPlayed', () => {
    player.playedCards.push(card);
    expect(player.megaCredits).to.eq(0);
    player.playCard(new EcologyResearch());
    runAllActions(game);
    expect(player.megaCredits).to.eq(4);
    player.playCard(new Bushes());
    runAllActions(game);
    expect(player.megaCredits).to.eq(4);
  });
});
