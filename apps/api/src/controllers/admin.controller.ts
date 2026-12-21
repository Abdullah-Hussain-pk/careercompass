/**
 * FILE: apps/api/src/controllers/admin.controller.ts
 * PURPOSE: Admin and expert routes: create/edit careers, scoring weights, user roles, expert proposals and their review.
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To let another role do an admin action -> add the role inside @Roles(...) on that route.
 *  - To add an admin tool -> add a route here and a method in services/career.service.ts.
 */
import { Controller, Post, Put, Patch, Body, Param, Req, Inject } from '@nestjs/common';
import { Roles, type AuthRequest } from '../auth/roles.decorator.js';
import { CareerService } from '../services/career.service.js';

@Controller('api')
export class AdminController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  /** POST /api/admin/careers - add a career. */
  @Roles('admin')
  @Post('admin/careers')
  createCareer(@Body() body: unknown) {
    return this.careerService.saveCareer(body);
  }

  /** PUT /api/admin/careers/:id - edit a career. */
  @Roles('admin')
  @Put('admin/careers/:id')
  updateCareer(@Param('id') careerId: string, @Body() body: unknown) {
    return this.careerService.saveCareer(body, careerId);
  }

  /** PUT /api/admin/weights - change scoring weights. */
  @Roles('admin')
  @Put('admin/weights')
  setWeights(@Body() body: unknown) {
    return this.careerService.setWeights(body);
  }

  /** PATCH /api/admin/users/:id/role - change a user's role. */
  @Roles('admin')
  @Patch('admin/users/:id/role')
  setUserRole(@Req() request: AuthRequest, @Param('id') userId: string, @Body() body: unknown) {
    return this.careerService.setRole(request.user, userId, body);
  }

  /** POST /api/proposals - expert proposes a career change. */
  @Roles('expert')
  @Post('proposals')
  createProposal(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.careerService.propose(request.user, body);
  }

  /** PATCH /api/admin/proposals/:id - approve or reject a proposal. */
  @Roles('admin')
  @Patch('admin/proposals/:id')
  reviewProposal(
    @Req() request: AuthRequest,
    @Param('id') proposalId: string,
    @Body() body: unknown,
  ) {
    return this.careerService.review(request.user, proposalId, body);
  }
}
