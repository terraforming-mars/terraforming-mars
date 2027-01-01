import {expect} from 'chai';
import {ColonizerTrainingCamp} from '../../../src/server/cards/base/ColonizerTrainingCamp';
import {MethaneFromTitan} from '../../../src/server/cards/base/MethaneFromTitan';
import {GalileanWaystation} from '../../../src/server/cards/colonies/GalileanWaystation';
import {ResearchCoordination} from '../../../src/server/cards/prelude/ResearchCoordination';
import {ResearchNetwork} from '../../../src/server/cards/prelude/ResearchNetwork';
import {Tag} from '@/common/cards/Tag';
import {setTrack} from '../../automa/FakeMarsBot';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('GalileanWaystation', () => {
  let card: GalileanWaystation;
  let player: TestPlayer;
  let player2: TestPlayer;

  beforeEach(() => {
    card = new GalileanWaystation();
    [/* game */, player, player2] = testGame(2);
  });

  it('Should play', () => {
    const card2 = new ColonizerTrainingCamp();
    const card3 = new MethaneFromTitan();
    player.playedCards.push(card2);
    player2.playedCards.push(card3);

    card.play(player);
    expect(player.production.megacredits).to.eq(2);
  });

  it('Correctly counts wildtags', () => {
    const card2 = new ColonizerTrainingCamp();
    const card3 = new MethaneFromTitan();
    const researchCoordination = new ResearchCoordination();
    const researchNetwork = new ResearchNetwork();

    player.playedCards.push(card2, researchCoordination); // Should include this wild tag
    player2.playedCards.push(card3, researchNetwork); // Should NOT include this wild tag

    card.play(player);
    expect(player.production.megacredits).to.eq(3);
  });

  it("counts half of MarsBot's Jovian track, rounded down", () => {
    const [game, player] = testGame(1, {automa: {enabled: true}});
    setTrack(game.marsBot!, Tag.JOVIAN, 5);

    card.play(player);

    expect(player.production.megacredits).eq(2);
  });
});
