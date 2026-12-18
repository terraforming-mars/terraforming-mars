import {randomUUID} from 'crypto';
import {AuthUserId, toAuthUserId} from '@/server/server/auth/AuthUser';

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
