/**
 * FILE: apps/api/src/controllers/auth.controller.ts
 * PURPOSE: Login-related routes: register, login, refresh, logout, who am I (GET /me) and delete my account (DELETE /me).
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To add a login-related route -> add a method here and the logic in auth/auth.service.ts.
 *  - To let other roles delete their account -> change @Roles('student') on `deleteAccount` and the check in auth.service.ts `remove`.
 */
import { Controller, Get, Post, Delete, Body, Req, Res, Inject } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service.js';
import { Public, Roles, type AuthRequest } from '../auth/roles.decorator.js';

@Controller('api')
export class AuthController {
  constructor(@Inject(AuthService) private authService: AuthService) {}

  /** POST /api/auth/register */
  @Public()
  @Post('auth/register')
  register(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    return this.authService.register(body, response);
  }

  /** POST /api/auth/login */
  @Public()
  @Post('auth/login')
  login(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    return this.authService.login(body, response);
  }

  /** POST /api/auth/refresh */
  @Public()
  @Post('auth/refresh')
  refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.authService.refresh(request, response);
  }

  /** POST /api/auth/logout */
  @Public()
  @Post('auth/logout')
  logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.authService.logout(request, response);
  }

  /** GET /api/me - the signed-in user. */
  @Get('me')
  currentUser(@Req() request: AuthRequest) {
    return request.user;
  }

  /** DELETE /api/me - student deletes own account. */
  @Roles('student')
  @Delete('me')
  deleteAccount(
    @Req() request: AuthRequest,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.remove(request.user, body, response);
  }
}
