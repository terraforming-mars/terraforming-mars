import {CardResource} from '@/common/CardResource';
import {CardName} from '@/common/cards/CardName';
import {BonusCardName} from '@/common/automa/BonusCardName';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotCardReveal} from '@/server/automa/MarsBotCardReveal';
import {ICard} from '@/server/cards/ICard';

/** A bonus card MarsBot resolves. */
export abstract class MarsBotBonusCard {
  public readonly name: BonusCardName;

  constructor(name: BonusCardName) {
    this.name = name;
  }

  /**
   * Resolves this card for `marsBot`.
   *
   * Returns true when the card must not be discarded: it was destroyed, or it went back into the bonus deck.
   */
  public abstract resolve(marsBot: IMarsBot): boolean;

  /** Logs that this card is destroyed, and returns true for `resolve` to pass on. */
  protected logDestroyed(marsBot: IMarsBot): boolean {
    marsBot.game.log('MarsBot (${0}): card destroyed', (b) => b.bonusCardName(this.name));
    return true;
  }

  /**
   * Removes the player's animal or microbe worth the most VP, for this card.
   *
   * False when no card has one MarsBot may remove. Cards that score their resources come first, then
   * the rest; a tie goes to a revealed project card (BGG 3360797).
   */
  protected maybeRemoveAnimalOrMicrobe(marsBot: IMarsBot): boolean {
    const game = marsBot.game;
    const humanPlayer = marsBot.humanPlayer;
    // Protected Habitat blocks animal/microbe removal
    const isProtected = humanPlayer.playedCards.has(CardName.PROTECTED_HABITATS);

    // Pets and Bioengineering Enclosure protect their resources from opponents
    const candidates = isProtected ? [] : humanPlayer.playedCards.filter((played) =>
      (played.resourceCount ?? 0) > 0 && played.protectedResources !== true &&
      (played.resourceType === CardResource.ANIMAL || played.resourceType === CardResource.MICROBE));
    if (candidates.length > 0) {
      const best = Math.max(...candidates.map(MarsBotBonusCard.vpPerResource));
      const tied = candidates.filter((played) => MarsBotBonusCard.vpPerResource(played) === best);
      const card = tied.length > 1 ? MarsBotCardReveal.pick(game, tied) ?? tied[0] : tied[0];
      humanPlayer.removeResourceFrom(card, 1, {removingPlayer: marsBot.player, log: false});
      game.log('MarsBot (${0}): removed 1 ${1} from ${2}',
        (b) => b.bonusCardName(this.name).rawString(card.resourceType ?? '').card(card));
      return true;
    }
    if (isProtected) {
      game.log('MarsBot (${0}): blocked by ${1}', (b) => b.bonusCardName(this.name).cardName(CardName.PROTECTED_HABITATS));
    } else {
      game.log('MarsBot (${0}): no animal/microbe resources to remove', (b) => b.bonusCardName(this.name));
    }
    return false;
  }

  /** The VP one resource on `card` is worth, or 0 when the card doesn't score its resources (Vermin included). */
  private static vpPerResource(card: ICard): number {
    const vp = card.victoryPoints;
    if (typeof vp === 'object' && vp.resourcesHere !== undefined) {
      return (vp.each ?? 1) / (vp.per ?? 1);
    }
    return 0;
  }
}
