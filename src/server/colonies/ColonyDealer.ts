import {IColony} from './IColony';
import {ColonyName} from '../../common/colonies/ColonyName';
import {Random} from '../../common/utils/Random';
import {ALL_COLONIES_TILES, BASE_COLONIES_TILES, COMMUNITY_COLONIES_TILES, PATHFINDERS_COLONIES_TILES} from './ColonyManifest';
import {GameOptions} from '../game/GameOptions';
import {comparing} from '../../common/utils/Ordering';
import {definedOrThrow, toName} from '../../common/utils/utils';

// TODO(kberg): Add ability to hard-code chosen colonies, separate from customColoniesList, so as to not be
// forced to rely on the RNG.
// TODO(kberg): Add ability to disable initial action that removes a colony in the solo game. (Or come up with
// a simple line of code to deal with solo games.)

export class ColonyDealer {
  private readonly gameColonies: ReadonlyArray<IColony>;
  public colonies: Array<IColony> = [];
  public discardedColonies: Array<IColony> = [];

  constructor(private rng: Random, private gameOptions: GameOptions) {
    let colonyTiles = BASE_COLONIES_TILES;

    if (ColonyDealer.includesCommunityColonies(gameOptions)) {
      colonyTiles = colonyTiles.concat(COMMUNITY_COLONIES_TILES);
    }
    if (gameOptions.expansions.pathfinders || gameOptions.expansions.moon) {
      colonyTiles = colonyTiles.concat(PATHFINDERS_COLONIES_TILES);
    }
    if (gameOptions.expansions.moon && !this.gameOptions.expansions.pathfinders) {
      // Leavitt II isn't built yet but this is pre-emptive
      colonyTiles.filter((c) => c.colonyName !== ColonyName.LEAVITT_II);
    }
    if (!gameOptions.expansions.venus) {
      colonyTiles = colonyTiles.filter((c) => c.colonyName !== ColonyName.VENUS);
    }
    if (!gameOptions.expansions.turmoil) {
      colonyTiles = colonyTiles.filter((c) => c.colonyName !== ColonyName.PALLAS);
    }
    if (!gameOptions.expansions.ares) {
      colonyTiles = colonyTiles.filter((c) => c.colonyName !== ColonyName.DEIMOS);
    }
    this.gameColonies = colonyTiles.map((cf) => new cf.Factory());
  }

  private static includesCommunityColonies(gameOptions: GameOptions) : boolean {
    if (gameOptions.expansions.community) {
      return true;
    }
    const communityColonyNames = COMMUNITY_COLONIES_TILES.map((cf) => cf.colonyName);
    return gameOptions.customColoniesList.some((colonyName) => communityColonyNames.includes(colonyName));
  }

  private shuffle(cards: Array<IColony> | ReadonlyArray<IColony>): Array<IColony> {
    const deck: Array<IColony> = [];
    const copy = cards.slice();
    while (copy.length) {
      deck.push(copy.splice(Math.floor(this.rng.nextInt(copy.length)), 1)[0]);
    }
    return deck;
  }

  /** The tiles the game chooses from: the custom list if there is one, or else `gameColonies`. */
  private colonyPool(): ReadonlyArray<IColony> {
    const customColonies = this.gameOptions.customColoniesList;
    if (customColonies.length > 0) {
      return customColonies.map((name) => {
        const {Factory} = definedOrThrow(ALL_COLONIES_TILES.find((c) => c.colonyName === name));
        return new Factory();
      });
    }
    return this.gameColonies;
  }

  public drawColonies(players: number): void {
    const colonies = this.colonyPool();

    const count = (players + 2) +
      (players <= 2 ? 1 : 0); // Two-player games and solo games get one more colony.

    if (colonies.length < count) {
      throw new Error(`Not enough valid colonies to choose from (want ${count}, has ${colonies.length}.) Remember that colonies like Venus and Pallas are invalid without Venus or Turmoil.`);
    }

    const tempDeck = this.shuffle(colonies);
    for (let i = 0; i < count; i++) {
      const colony = tempDeck.pop();
      if (colony === undefined) {
        throw new Error('Not enough colonies');
      }
      this.colonies.push(colony);
    }

    this.discardedColonies.push(...tempDeck);
    this.discardedColonies.sort(comparing(toName));
    this.colonies.sort(comparing(toName));
  }

  public restore(activeColonies: Array<IColony>): void {
    this.colonies = [...activeColonies];
    this.discardedColonies = this.colonyPool().filter((c) => {
      return !activeColonies.some((ac) => ac.name === c.name);
    });
    this.discardedColonies.sort(comparing(toName));
  }
}
