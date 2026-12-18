import {GameId, PlayerId} from '@/common/Types';

/** A game in which the logged-in account holds a seat, as `api/me/games` describes it. */
export type MyGame = {
  gameId: GameId;
  /** The account's seat in the game. */
  playerId: PlayerId;
  /** The names of the other players. */
  otherPlayers: Array<string>;
  generation: number;
  /** True when the game is over. */
  finished: boolean;
  /** When the game was created, in milliseconds since the epoch. */
  createdTimeMillis: number;
  /** True when the game is waiting on this seat. Only known for games in memory; false for the rest. */
  yourTurn: boolean;
};

/** The body of the `api/me/games` response: the account's most recently claimed seats, newest first. */
export type MyGamesResponse = {
  games: Array<MyGame>;
};
