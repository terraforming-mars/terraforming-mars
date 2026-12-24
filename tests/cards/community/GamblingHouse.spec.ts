import {expect} from 'chai';
import {GamblingHouse} from '@/server/cards/community/GamblingHouse';
import {Donation} from '@/server/cards/prelude/Donation';
import {CyanobacteriaPods} from '@/server/cards/community/CyanobacteriaPods';
import {IGame} from '@/server/IGame';
import {SelectCard} from '@/server/inputs/SelectCard';
import {IPreludeCard} from '@/server/cards/prelude/IPreludeCard';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('GamblingHouse', () => {
  let card: GamblingHouse;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new GamblingHouse();
    [game, player] = testGame(1, {expansions: {prelude: true}});
  });

  it('play', () => {
    const donation = new Donation();
    game.preludeDeck.drawPile.push(donation);

    const selectCard = cast(card.play(player), SelectCard<IPreludeCard>);

    expect(selectCard.cards).deep.eq([donation]);
    expect(player.megaCredits).to.eq(5);

    selectCard.cb([donation]);
    runAllActions(game);

    expect(player.megaCredits).to.eq(26);
    expect(player.playedCards.asArray()).contains(donation);
  });

  it('play, drawn prelude fizzles', () => {
    player.megaCredits = 0;
    const cyanobacteriaPods = new CyanobacteriaPods();
    game.preludeDeck.drawPile.push(cyanobacteriaPods);

    const selectCard = cast(card.play(player), SelectCard<IPreludeCard>);
    // Gambling House's 5 M€ are not enough to pay for Cyanobacteria Pods.
    selectCard.cb([cyanobacteriaPods]);
    runAllActions(game);

    expect(player.megaCredits).to.eq(20);
    expect(game.preludeDeck.discardPile).contains(cyanobacteriaPods);
  });
});
