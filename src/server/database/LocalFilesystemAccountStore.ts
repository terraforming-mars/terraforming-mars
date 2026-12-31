import {existsSync, mkdirSync} from 'fs';
import {readFile, writeFile} from 'fs/promises';
import {IAccountStore} from '@/server/database/IAccountStore';
import {Account, AccountId, AccountSeat} from '@/server/server/auth/Account';
import {AuthUserId} from '@/server/server/auth/AuthUser';

const path = require('path');

/** An account store that keeps its files in folders under a `LocalFilesystem` database's folder. */
export class LocalFilesystemAccountStore implements IAccountStore {
  private readonly accountsFolder: string;
  private readonly loginsFolder: string;
  private readonly accountSeatsFolder: string;

  constructor(dbFolder: string) {
    this.accountsFolder = path.resolve(dbFolder, 'accounts');
    this.loginsFolder = path.resolve(dbFolder, 'logins');
    this.accountSeatsFolder = path.resolve(dbFolder, 'account_seats');
  }

  /** Creates the store's folders. The database's folder must already exist. */
  public initialize(): void {
    for (const folder of [this.accountsFolder, this.loginsFolder, this.accountSeatsFolder]) {
      if (!existsSync(folder)) {
        mkdirSync(folder);
      }
    }
  }

  /** The name of the file for `id`, which is an account id or a login id. */
  private static idFilename(folder: string, id: AccountId | AuthUserId): string {
    const name = id.replace(':', '-');
    if (!/^[A-Za-z0-9_-]+$/.test(name)) {
      throw new Error('Invalid id ' + id);
    }
    return path.resolve(folder, `${name}.json`);
  }

  async getAccount(accountId: AccountId): Promise<Account | undefined> {
    const filename = LocalFilesystemAccountStore.idFilename(this.accountsFolder, accountId);
    if (!existsSync(filename)) {
      return undefined;
    }
    return JSON.parse((await readFile(filename)).toString());
  }

  async getAccountIdForLogin(loginId: AuthUserId): Promise<AccountId | undefined> {
    const filename = LocalFilesystemAccountStore.idFilename(this.loginsFolder, loginId);
    if (!existsSync(filename)) {
      return undefined;
    }
    const login: {accountId: AccountId} = JSON.parse((await readFile(filename)).toString());
    return login.accountId;
  }

  async createAccount(account: Account, loginId: AuthUserId): Promise<void> {
    const accountFilename = LocalFilesystemAccountStore.idFilename(this.accountsFolder, account.id);
    await writeFile(accountFilename, JSON.stringify(account, null, 2));

    const loginFilename = LocalFilesystemAccountStore.idFilename(this.loginsFolder, loginId);
    const login = {accountId: account.id};
    // `wx` refuses a login that already belongs to an account.
    await writeFile(loginFilename, JSON.stringify(login, null, 2), {flag: 'wx'});
  }

  /** Reads every seat `accountId` claimed, in no particular order. */
  private async readAccountSeats(accountId: AccountId): Promise<Array<AccountSeat>> {
    const filename = LocalFilesystemAccountStore.idFilename(this.accountSeatsFolder, accountId);
    if (!existsSync(filename)) {
      return [];
    }
    return JSON.parse((await readFile(filename)).toString());
  }

  async addAccountSeat(seat: AccountSeat): Promise<void> {
    const seats = await this.readAccountSeats(seat.accountId);
    if (seats.some((s) => s.gameId === seat.gameId && s.playerId === seat.playerId)) {
      return;
    }
    seats.push(seat);
    const filename = LocalFilesystemAccountStore.idFilename(this.accountSeatsFolder, seat.accountId);
    await writeFile(filename, JSON.stringify(seats, null, 2));
  }

  async getAccountSeats(accountId: AccountId, limit: number): Promise<Array<AccountSeat>> {
    return (await this.readAccountSeats(accountId))
      .sort((a, b) => b.claimedTimeMillis - a.claimedTimeMillis)
      .slice(0, limit);
  }
}
