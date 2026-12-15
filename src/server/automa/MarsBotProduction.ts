import {ALL_RESOURCES, Resource} from '@/common/Resource';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotTrack} from '@/server/automa/MarsBotBoard';
import {From} from '@/server/logs/From';
import {Production} from '@/server/player/Production';

/**
 * The production of MarsBot's player, which is how far its tracks have advanced (rulebook A, p.4-5).
 *
 * Each resource reads as the position of the track that carries it. MarsBot produces nothing, so a gain does nothing.
 */
export class MarsBotProduction extends Production {
  constructor(private readonly marsBot: IMarsBot) {
    super(marsBot.player);
    // `BaseStock` declares the resources as fields, which a subclass can't override with getters.
    for (const resource of ALL_RESOURCES) {
      Object.defineProperty(this, resource, {
        get: () => this.trackOf(resource)?.position ?? 0,
        set: () => {},
      });
    }
  }

  /**
   * Moves the track that carries `resource` back, stopping at its start.
   *
   * The rulebook says one space, but a decrease of several steps moves it that many (BGG 3355768).
   */
  public override add(resource: Resource, amount: number, options?: {log: boolean, from?: From, stealing?: boolean}): void {
    const track = this.trackOf(resource);
    if (track === undefined) {
      return;
    }
    let steps = 0;
    while (steps < -amount && track.regress()) {
      steps++;
    }
    if (options?.log === true) {
      this.logUnitDelta(resource, -steps, /* production*/ true, options.from, options.stealing);
    }
  }

  private trackOf(resource: Resource): MarsBotTrack | undefined {
    return this.marsBot.marsBotBoard.tracks.find((track) => track.definition.productions.includes(resource));
  }
}
