/**
 * FILE: apps/api/src/controllers/careers.controller.ts
 * PURPOSE: Routes for browsing careers and the student career tools: matches, feedback, skill roadmap and milestones.
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change who sees inactive careers -> edit the `['admin', 'expert']` list in `listCareers`.
 *  - To add a student career feature -> add a route here and a method in services/career.service.ts.
 */
import { Controller, Get, Put, Body, Param, Req, Inject } from '@nestjs/common';
import { Roles, type AuthRequest } from '../auth/roles.decorator.js';
import { CareerService } from '../services/career.service.js';

@Controller('api')
export class CareersController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  /** GET /api/careers - admins/experts see all, others only active careers. */
  @Get('careers')
  async listCareers(@Req() request: AuthRequest) {
    const careers = await this.careerService.careers();
    // CHANGE HERE: roles that may see inactive careers.
    return ['admin', 'expert'].includes(request.user.role)
      ? careers
      : careers.filter((career) => career.active);
  }

  /** GET /api/recommendations - the student's top matches. */
  @Roles('student')
  @Get('recommendations')
  recommendations(@Req() request: AuthRequest) {
    return this.careerService.recommendations(request.user);
  }

  /** PUT /api/careers/:id/feedback - thumbs/star rating. */
  @Roles('student')
  @Put('careers/:id/feedback')
  saveFeedback(@Req() request: AuthRequest, @Param('id') careerId: string, @Body() body: unknown) {
    return this.careerService.feedback(request.user, careerId, body);
  }

  /** GET /api/careers/:id/roadmap - skill gaps for one career. */
  @Roles('student')
  @Get('careers/:id/roadmap')
  roadmap(@Req() request: AuthRequest, @Param('id') careerId: string) {
    return this.careerService.roadmap(request.user, careerId);
  }

  /** PUT /api/careers/:id/milestones/:skill - tick a skill milestone. */
  @Roles('student')
  @Put('careers/:id/milestones/:skill')
  saveMilestone(
    @Req() request: AuthRequest,
    @Param('id') careerId: string,
    @Param('skill') skillId: string,
    @Body() body: unknown,
  ) {
    return this.careerService.milestone(request.user, careerId, skillId, body);
  }
}
