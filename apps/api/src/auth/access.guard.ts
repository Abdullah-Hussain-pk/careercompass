/**
 * FILE: apps/api/src/auth/access.guard.ts
 * PURPOSE: Global security guard: runs before every route, requires login (unless @Public) and checks the @Roles list.
 * USED BY: app.module.ts (registered for all routes).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the "not allowed" message -> edit the ForbiddenException text.
 *  - To change who can open a route -> change its @Roles(...) tag in the controller, not here.
 */
import {
  Injectable,
  Inject,
  ForbiddenException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service.js';
import type { AuthRequest } from './roles.decorator.js';
import type { Role } from '../../../../packages/shared/index.js';

/** Checks login and role for every request. Returns true to allow it. */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(AuthService) private auth: AuthService,
    @Inject(Reflector) private reflector: Reflector,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    if (this.reflector.getAllAndOverride('public', [ctx.getHandler(), ctx.getClass()])) return true;
    const req = ctx.switchToHttp().getRequest<AuthRequest>();
    req.user = await this.auth.authenticate(req);
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (roles && !roles.includes(req.user.role))
      throw new ForbiddenException('This action is not available for your role.');
    return true;
  }
}
