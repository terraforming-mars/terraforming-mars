import * as responses from '../server/responses';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {MeResponse} from '@/common/app/MeResponse';

/** Describes the logged-in account. */
export class ApiMe extends Handler {
  public static readonly INSTANCE = new ApiMe();

  public override get(req: Request, res: Response, ctx: Context): Promise<void> {
    if (ctx.account === undefined || ctx.user === undefined) {
      responses.unauthorized(req, res);
      return Promise.resolve();
    }
    const response: MeResponse = {
      displayName: ctx.account.displayName,
      provider: ctx.user.provider,
      createdTimeMillis: ctx.account.createdTimeMillis,
    };
    responses.writeJson(res, response);
    return Promise.resolve();
  }
}
