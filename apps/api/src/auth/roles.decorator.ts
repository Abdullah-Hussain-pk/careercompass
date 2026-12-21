/**
 * FILE: apps/api/src/auth/roles.decorator.ts
 * PURPOSE: Defines the @Roles(...) and @Public() tags used on API routes, plus the AuthRequest type (a request with `.user`).
 * USED BY: All controllers and access.guard.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To make a route open to everyone -> put @Public() above it in its controller.
 *  - To restrict a route to certain roles -> put @Roles('admin') (or several roles) above it.
 */
import { SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { User, Role } from '../../../../packages/shared/index.js';

/** An Express request after login: `request.user` is the signed-in user. */
export type AuthRequest = Request & { user: User };

/** Route tag: only these roles may call the route. */
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

/** Route tag: no login needed. */
export const Public = () => SetMetadata('public', true);
