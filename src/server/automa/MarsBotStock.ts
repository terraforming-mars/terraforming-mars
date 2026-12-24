import {ALL_RESOURCES, Resource} from '@/common/Resource';
import {Units} from '@/common/Units';
import {sum} from '@/common/utils/utils';
import {CrashSiteCleanup} from '@/server/cards/promo/CrashSiteCleanup';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {From, isFromPlayer} from '@/server/logs/From';
import {Stock} from '@/server/player/Stock';

/**
 * The stock of MarsBot's player, whose only resource is MarsBot's M€ supply.
 *
 * Every resource reads as that supply, so a card that removes or steals any of them takes M€ instead, and a thief
 * gains the resource it came for (rulebook A, p.4). MarsBot doesn't use resources, so a gain does nothing.
 */
export class MarsBotStock extends Stock {
  constructor(private readonly marsBot: IMarsBot) {
    super(marsBot.player);
    // `BaseStock` declares the resources as fields, which a subclass can't override with getters.
    for (const resource of ALL_RESOURCES) {
      Object.defineProperty(this, resource, {
        get: () => this.marsBot.megacredits,
        set: () => {},
      });
    }
  }

  /** Returns true when the M€ supply covers all of `units` together. */
  public override has(units: Units): boolean {
    return this.marsBot.megacredits >= sum(Units.values(units));
  }

  /** Returns true when the M€ supply covers every loss in `units` together. */
  public override canAdjust(units: Units): boolean {
    return this.marsBot.megacredits >= sum(Units.values(units).map((amount) => Math.max(0, -amount)));
  }

  /** Takes a loss of `resource` from the M€ supply, stopping at zero. */
  public override add(resource: Resource, amount: number, options?: {log?: boolean, from?: From, stealing?: boolean}): void {
    if (amount >= 0) {
      return;
    }
    const lost = this.marsBot.loseMc(-amount);
    if (options?.log === true) {
      this.logUnitDelta(resource, -lost, /* production*/ false, options.from, options.stealing);
    }
    const from = options?.from;
    if (isFromPlayer(from)) {
      CrashSiteCleanup.resourceHook(this.player, resource, -lost, from.player);
    }
  }
}
