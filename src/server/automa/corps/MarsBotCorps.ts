import {CardName} from '@/common/cards/CardName';
import {Expansions} from '@/common/cards/GameModule';
import {Random} from '@/common/utils/Random';
import {MarsBotCorp} from '@/server/automa/MarsBotCorp';
import {AutomaCorpManifest, AutomaManifest} from '@/server/automa/corps/AutomaManifest';
import {AUTOMA_BASE_MANIFEST} from '@/server/automa/corps/AutomaBaseManifest';
import {AUTOMA_COLONIES_MANIFEST} from '@/server/automa/corps/AutomaColoniesManifest';
import {AUTOMA_PRELUDE_MANIFEST} from '@/server/automa/corps/AutomaPreludeManifest';
import {AUTOMA_PROMO_MANIFEST} from '@/server/automa/corps/AutomaPromoManifest';
import {AUTOMA_TURMOIL_MANIFEST} from '@/server/automa/corps/AutomaTurmoilManifest';
import {AUTOMA_VENUS_MANIFEST} from '@/server/automa/corps/AutomaVenusManifest';

const ALL_MANIFESTS: ReadonlyArray<AutomaManifest> = [
  AUTOMA_BASE_MANIFEST,
  AUTOMA_PRELUDE_MANIFEST,
  AUTOMA_PROMO_MANIFEST,
  AUTOMA_VENUS_MANIFEST,
  AUTOMA_COLONIES_MANIFEST,
  AUTOMA_TURMOIL_MANIFEST,
];

/** Every corporation MarsBot can play. */
export class MarsBotCorps {
  private static readonly ALL: Readonly<AutomaCorpManifest> = Object.assign({}, ...ALL_MANIFESTS.map((manifest) => manifest.corps));

  /** Returns MarsBot's version of corporation `name`, undefined when it has none. */
  public static get(name: CardName): MarsBotCorp | undefined {
    return MarsBotCorps.ALL[name];
  }

  /**
   * Chooses MarsBot's corporation at random.
   *
   * Leaves out `humanCorp`, the one the player has, and those marked with expansions when none of them is in play.
   */
  public static choose(humanCorp: CardName, expansions: Readonly<Expansions>, random: Random): MarsBotCorp {
    const eligible = Object.values(MarsBotCorps.ALL).filter((corp) => {
      return corp.name !== humanCorp &&
        (corp.requiredExpansions === undefined || corp.requiredExpansions.some((expansion) => expansions[expansion]));
    });
    return eligible[random.nextInt(eligible.length)];
  }
}
