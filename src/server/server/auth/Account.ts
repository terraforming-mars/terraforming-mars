import {randomUUID} from 'crypto';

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
