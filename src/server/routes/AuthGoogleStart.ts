import {AuthStart} from '@/server/routes/AuthStart';
import {googleAuthorizeUrl} from '@/server/server/auth/google';

/** Starts a Google login. */
export class AuthGoogleStart extends AuthStart {
  public static readonly INSTANCE = new AuthGoogleStart();
  protected override readonly provider = 'google';

  protected override authorizeUrl(state: string): string {
    return googleAuthorizeUrl(state);
  }
}
