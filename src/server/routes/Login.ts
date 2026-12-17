import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {ServeAsset} from './ServeAsset';
import {RouteError} from './RouteError';

/**
 * Show the Login page.
 */
export class Login extends Handler {
  public static readonly INSTANCE = new Login();
  private constructor() {
    super();
  }

  public override get(req: Request, res: Response, ctx: Context): Promise<void> {
    if (ctx.loginProviders.length === 0) {
      throw RouteError.forbidden('Auth is not configured for this server.');
    }
    req.url = '/build/index.html';
    return ServeAsset.INSTANCE.get(req, res, ctx);
  }
}
