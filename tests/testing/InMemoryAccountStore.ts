import {IAccountStore} from '@/server/database/IAccountStore';
import {Account, AccountId, AccountSeat} from '@/server/server/auth/Account';
import {AuthUserId} from '@/server/server/auth/AuthUser';

export class InMemoryAccountStore implements IAccountStore {
  private accounts: Map<AccountId, Account> = new Map();
  private logins: Map<AuthUserId, AccountId> = new Map();
  private accountSeats: Array<AccountSeat> = [];

  getAccount(accountId: AccountId): Promise<Account | undefined> {
    return Promise.resolve(this.accounts.get(accountId));
  }

  getAccountIdForLogin(loginId: AuthUserId): Promise<AccountId | undefined> {
    return Promise.resolve(this.logins.get(loginId));
  }

  createAccount(account: Account, loginId: AuthUserId): Promise<void> {
    if (this.logins.has(loginId)) {
      return Promise.reject(new Error(`${loginId} already belongs to an account`));
    }
    this.accounts.set(account.id, account);
    this.logins.set(loginId, account.id);
    return Promise.resolve();
  }

  addAccountSeat(seat: AccountSeat): Promise<void> {
    if (!this.accountSeats.some((s) => s.gameId === seat.gameId && s.playerId === seat.playerId)) {
      this.accountSeats.push(seat);
    }
    return Promise.resolve();
  }

  getAccountSeats(accountId: AccountId, limit: number): Promise<Array<AccountSeat>> {
    const seats = this.accountSeats
      .filter((s) => s.accountId === accountId)
      .sort((a, b) => b.claimedTimeMillis - a.claimedTimeMillis)
      .slice(0, limit);
    return Promise.resolve(seats);
  }
}
