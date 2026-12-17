import {AuthStart} from './AuthStart';
import {discordAuthorizeUrl} from '../server/auth/discord';

/** Starts a Discord login. */
export class AuthDiscordStart extends AuthStart {
  public static readonly INSTANCE = new AuthDiscordStart();
  protected override readonly provider = 'discord';

  protected override authorizeUrl(state: string): string {
    return discordAuthorizeUrl(state);
  }
}
