import {LoginProvider} from '@/common/app/LoginProvider';

/** The body of the `api/me` response: the logged-in account. */
export type MeResponse = {
  displayName: string;
  /** The provider the account logs in with. */
  provider: LoginProvider;
  /** When the account was created, in milliseconds since the epoch. */
  createdTimeMillis: number;
};
