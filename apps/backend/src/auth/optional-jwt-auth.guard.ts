import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Optional JWT guard — attaches req.user if a valid token is provided,
 * but does NOT reject the request if no token is present.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  // Override to never throw when auth fails — just leave req.user as undefined
  handleRequest(_err: any, user: any) {
    return user || null;
  }
}
