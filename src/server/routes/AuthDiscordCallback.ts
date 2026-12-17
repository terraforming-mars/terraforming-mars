import {AuthCallback} from './AuthCallback';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {getDiscordUser, toDiscordAuthUser} from '@/server/server/auth/discord';

/** Receives the authentication response from Discord. */
export class AuthDiscordCallback extends AuthCallback {
  public static readonly INSTANCE = new AuthDiscordCallback();
  protected override readonly provider = 'discord';

  protected override async fetchAuthUser(code: string): Promise<AuthUser> {
    return toDiscordAuthUser(await getDiscordUser(code));
  }
}
