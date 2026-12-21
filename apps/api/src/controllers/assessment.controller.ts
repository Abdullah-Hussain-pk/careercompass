/**
 * FILE: apps/api/src/controllers/assessment.controller.ts
 * PURPOSE: Routes for the student assessment: submit the finished test and autosave a draft.
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change what the assessment accepts -> edit the z.object in `assessment` / `draft` in services/career.service.ts.
 *  - To change scoring -> packages/shared/scoring.ts.
 */
import { Controller, Post, Put, Body, Req, Inject } from '@nestjs/common';
import { Roles, type AuthRequest } from '../auth/roles.decorator.js';
import { CareerService } from '../services/career.service.js';

@Controller('api')
export class AssessmentController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  /** POST /api/assessments - submit answers and skills, get new matches. */
  @Roles('student')
  @Post('assessments')
  submitAssessment(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.careerService.assessment(request.user, body);
  }

  /** PUT /api/assessment-draft - autosave progress. */
  @Roles('student')
  @Put('assessment-draft')
  saveDraft(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.careerService.draft(request.user, body);
  }
}
