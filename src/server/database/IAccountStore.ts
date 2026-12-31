import {Account, AccountId, AccountSeat} from '@/server/server/auth/Account';
import {AuthUserId} from '@/server/server/auth/AuthUser';

/** A store of accounts, their logins, and the seats they claimed. */
export interface IAccountStore {
  /** Fetches the account `accountId`, or undefined when there is none. */
  getAccount(accountId: AccountId): Promise<Account | undefined>;

  /** Fetches the id of the account `loginId` belongs to, or undefined when it belongs to none. */
  getAccountIdForLogin(loginId: AuthUserId): Promise<AccountId | undefined>;

  /** Stores a new `account`, then `loginId` as its login. */
  createAccount(account: Account, loginId: AuthUserId): Promise<void>;

  /** Records that an account claimed a seat. */
  addAccountSeat(seat: AccountSeat): Promise<void>;

  /** Fetches the seats `accountId` claimed, newest first, at most `limit` of them. */
  getAccountSeats(accountId: AccountId, limit: number): Promise<Array<AccountSeat>>;
}
