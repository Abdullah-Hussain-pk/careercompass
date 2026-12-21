/**
 * FILE: apps/api/src/controllers/profile.controller.ts
 * PURPOSE: Routes for the signed-in user's own data: profile update, dashboard data, notifications.
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change what a profile can store -> edit `profile` in services/career.service.ts and the profiles table.
 *  - To change dashboard data -> edit `dashboard` in services/career.service.ts.
 */
import { Controller, Get, Put, Body, Req, Inject } from '@nestjs/common';
import type { AuthRequest } from '../auth/roles.decorator.js';
import { CareerService } from '../services/career.service.js';

@Controller('api')
export class ProfileController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  /** PUT /api/me - update own profile. */
  @Put('me')
  updateProfile(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.careerService.profile(request.user, body);
  }

  /** GET /api/dashboard - home page data for the user's role. */
  @Get('dashboard')
  dashboard(@Req() request: AuthRequest) {
    return this.careerService.dashboard(request.user);
  }

  /** PUT /api/notifications/read - mark all notifications as read. */
  @Put('notifications/read')
  markNotificationsRead(@Req() request: AuthRequest) {
    return this.careerService.readNotifications(request.user);
  }
}
