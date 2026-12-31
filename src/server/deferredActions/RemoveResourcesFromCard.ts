import {IPlayer} from '../IPlayer';
import {CardResource} from '../../common/CardResource';
import {OrOptions} from '../inputs/OrOptions';
import {SelectCard} from '../inputs/SelectCard';
import {SelectOption} from '../inputs/SelectOption';
import {ICard} from '../cards/ICard';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {Message} from '../../common/logs/Message';
import {message} from '../logs/MessageBuilder';
import {CardName} from '../../common/cards/CardName';
import {PlayerInput} from '../PlayerInput';

export type Source = 'self' | 'opponents' | 'all';
export type Response = {card: ICard, owner: IPlayer, proceed: boolean} | {card: undefined, owner: undefined, proceed: boolean};
export class RemoveResourcesFromCard extends DeferredAction<Response> {
  public cardResource: CardResource | undefined;
  public count: number;
  private source: Source;
  private mandatory: boolean;
  private blockable: boolean;
  private autoselect: boolean;
  private title: string | Message;
  private log: boolean;
  private min: number;

  public override priority: Priority = Priority.ATTACK_OPPONENT;
  constructor(
    player: IPlayer,
    cardResource: CardResource | undefined,
    count: number = 1,
    options?: {
      /** Which players to take from. Default all. */
      source?: Source,
      /** Resource must be removed (either it's a cost or the icon is not red-bordered.) default true. */
      mandatory?: boolean,
      /** If there's only one card, automatically select it. Default is true. Ignored if mandatory is false. */
      autoselect?: boolean
      title?: string | Message,
      blockable?: boolean,
      /** Log the removal. Default true. */
      log?: boolean,
      /** Minimum resources a card must have to be offered as a target. Default 1 — most callers remove "up to count," not exactly count. */
      min?: number,
    }) {
    super(player, Priority.ATTACK_OPPONENT);
    this.cardResource = cardResource;
    this.count = count;
    this.source = options?.source ?? 'all';
    this.mandatory = options?.mandatory ?? true;
    this.blockable = options?.blockable ?? true;
    this.autoselect = options?.autoselect ?? true;
    this.log = options?.log ?? true;
    this.title = options?.title ?? (`Select card to remove ${count} ${cardResource}(s)`);
    this.min = options?.min ?? 1;
    if (this.source === 'self') {
      this.priority = Priority.LOSE_RESOURCE_OR_PRODUCTION;
      if (this.blockable) {
        throw new Error('Cannot block removing resources from self');
      }
    }
  }

  public execute() {
    if (this.source !== 'self' && this.player.game.gameMode === 'solo') {
      this.player.resolveInsuranceInSoloGame();
      this.cb({card: undefined, owner: undefined, proceed: true});
      return undefined;
    }

    const cards = RemoveResourcesFromCard.getAvailableTargetCards(this.player, this.cardResource, this.source, this.min);

    const marsBotOptions = this.player.game.marsBot?.hooks.getRemoveResourceOptions(
      this.player, this.count, this.source, () => this.cb({card: undefined, owner: undefined, proceed: true}), this.cardResource) ?? [];

    if (cards.length === 0 && marsBotOptions.length === 0) {
      this.cb({card: undefined, owner: undefined, proceed: false});
      return undefined;
    }

    const selectCard = cards.length === 0 ? undefined : new SelectCard(
      this.title,
      'Remove resource(s)',
      cards,
      {showOwner: this.source !== 'self'})
      .andThen(([card]) => {
        this.attack(card);
        return undefined;
      });

    const options: Array<PlayerInput> = [...marsBotOptions];
    if (selectCard !== undefined) {
      // Default to MarsBot rather than to a card, which is usually the player's own.
      if (marsBotOptions.length > 0) {
        selectCard.eligibleForDefault = false;
      }
      options.unshift(selectCard);
    }

    if (this.mandatory) {
      if (marsBotOptions.length === 0 && cards.length === 1 && this.autoselect === true) {
        this.attack(cards[0]);
        return undefined;
      }
      if (cards.length === 0 && marsBotOptions.length === 1) {
        marsBotOptions[0].cb(undefined);
        return undefined;
      }
      return options.length === 1 ? options[0] : new OrOptions(...options);
    }

    return new OrOptions(
      ...options,
      new SelectOption('Do not remove'));
  }

  private attack(card: ICard) {
    const target = this.player.game.getCardPlayerOrThrow(card.name);

    const resolve = (proceed: boolean) => {
      if (proceed) {
        target.removeResourceFrom(card, this.count, {removingPlayer: this.player, log: this.log});
      }
      this.cb({card: card, owner: target, proceed: proceed});
      return undefined;
    };
    if (this.blockable === false) {
      resolve(true);
      return;
    }
    const msg = message('${0} ${1} from ${2}', (b) => b.number(this.count).string(card.resourceType || 'resources').card(card));
    target.maybeBlockAttack(this.player, msg, resolve);
  }

  /** True when a card, or MarsBot's M€ supply or colony storage, can be removed from. */
  public static hasAvailableTargets(player: IPlayer, resourceType: CardResource | undefined, source: Source = 'all', min: number = 1): boolean {
    return player.game.marsBot?.hooks.hasRemoveResourceTarget(source, resourceType) === true ||
      RemoveResourcesFromCard.getAvailableTargetCards(player, resourceType, source, min).length > 0;
  }

  public static getAvailableTargetCards(player: IPlayer, resourceType: CardResource | undefined, source: Source = 'all', min: number = 1): Array<ICard> {
    const resourceCards: Array<ICard> = [];
    for (const p of player.game.players) {
      if (p === player) {
        if (source !== 'opponents') {
          for (const card of p.getCardsWithResources(resourceType)) {
            if (card.resourceCount < min) {
              continue;
            }
            // Protected resources can't be removed, even by the owner (e.g. Pets), except for
            // Bioengineering Enclosure, whose protection only stops *other* players.
            if (card.protectedResources === true && card.name !== CardName.BIOENGINEERING_ENCLOSURE) {
              continue;
            }
            resourceCards.push(card);
          }
        }
      } else {
        if (source !== 'self') {
          const hasProtetedHabitats = p.tableau.has(CardName.PROTECTED_HABITATS);
          for (const card of p.getCardsWithResources(resourceType)) {
            if (card.resourceCount < min) {
              continue;
            }
            if (card.protectedResources === true) {
              continue;
            }
            if (hasProtetedHabitats) {
              if (card.resourceType === CardResource.ANIMAL || card.resourceType === CardResource.MICROBE) {
                continue;
              }
            }
            resourceCards.push(card);
          }
        }
      }
    }
    return resourceCards;
  }
}
