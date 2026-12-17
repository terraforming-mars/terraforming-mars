import {AuthCallback} from '@/server/routes/AuthCallback';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {getGoogleUser, toGoogleAuthUser} from '@/server/server/auth/google';

/** Receives the authentication response from Google. */
export class AuthGoogleCallback extends AuthCallback {
  public static readonly INSTANCE = new AuthGoogleCallback();
  protected override readonly provider = 'google';

  protected override async fetchAuthUser(code: string): Promise<AuthUser> {
    return toGoogleAuthUser(await getGoogleUser(code));
  }
}
