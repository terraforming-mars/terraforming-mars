import {randomUUID} from 'crypto';
import {AuthUserId, toAuthUserId} from '@/server/server/auth/AuthUser';
import {GameId, PlayerId} from '@/common/Types';
import {MAX_PLAYER_NAME_LENGTH} from '@/common/constants';

const PREFIX = 'account:';

/** The id of an account, e.g. `account:4f0c9b6e-…`. Never shown to other players. */
export type AccountId = `account:${string}`;

/** Creates a new, random account id. */
export function newAccountId(): AccountId {
  return `${PREFIX}${randomUUID()}`;
}

/** True when `value` is an account id. */
export function isAccountId(value: unknown): value is AccountId {
  return typeof value === 'string' && value.startsWith(PREFIX) && value.length > PREFIX.length;
}

/** Who holds a seat: an account, or, for seats claimed before accounts, a login. */
export type SeatOwner = AccountId | AuthUserId;

/**
 * Reads a saved seat owner.
 *
 * Throws when `value` is neither an account id nor a login id.
 */
export function toSeatOwner(value: string): SeatOwner {
  return isAccountId(value) ? value : toAuthUserId(value);
}

/** A person who plays on this server, created at their first login. */
export type Account = {
  id: AccountId;
  /** The name shown for this account, at most `MAX_PLAYER_NAME_LENGTH` characters. */
  displayName: string;
  /** When a ban on this account ends, in milliseconds since the epoch. Unset when it isn't banned. */
  bannedUntilMillis?: number;
  createdTimeMillis: number;
};

/** A seat an account claimed. */
export type AccountSeat = {
  accountId: AccountId;
  gameId: GameId;
  playerId: PlayerId;
  claimedTimeMillis: number;
};

/** Converts `name`, e.g. a login provider's name for someone, into a display name: trimmed and cut to length. */
export function toDisplayName(name: string): string {
  return name.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
}
