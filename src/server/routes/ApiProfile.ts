import * as responses from '../server/responses';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {ProfileResponse} from '@/common/app/ProfileResponse';

/**
 * Reports who is logged in, whether this server has Require Login turned on, and how users can log in.
 */
export class ApiProfile extends Handler {
  public static readonly INSTANCE = new ApiProfile();

  public override get(_req: Request, res: Response, ctx: Context): Promise<void> {
    const response: ProfileResponse = {
      success: true,
      requireLoginEnabled: ctx.requireLoginEnabled,
      loginProviders: ctx.loginProviders,
    };
    if (ctx.user !== undefined) {
      response.user = {
        name: ctx.account?.displayName ?? ctx.user.name,
        hasAccount: ctx.account !== undefined,
      };
    }
    responses.writeJson(res, response);
    return Promise.resolve();
  }
}
