/**
 * FILE: apps/api/src/controllers/health.controller.ts
 * PURPOSE: Public routes: GET /api/meta (questions, skills, interest info for the website) and GET /api/health (is the server up).
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To send more static data to the website -> add it to the object returned by `meta`.
 *  - To add another public route -> add a method with @Public() @Get('name').
 */
import { Controller, Get, Inject } from '@nestjs/common';
import { Public } from '../auth/roles.decorator.js';
import { config } from '../config/config.js';
import { CareerService } from '../services/career.service.js';
import { questions, skillCatalog, interestInfo } from '../../../../packages/shared/index.js';

@Controller('api')
export class HealthController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  /** Static data the website needs before login. */
  @Public()
  @Get('meta')
  meta() {
    return { mode: config.mode, questions, skillCatalog, interestInfo };
  }

  /** Checks the database answers. */
  @Public()
  @Get('health')
  async health() {
    await this.careerService.db.q('select 1');
    return { status: 'ok', mode: config.mode };
  }
}

/** Root-level health check (GET /health) for cloud hosting platforms like Render. */
@Controller()
export class RootHealthController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  @Public()
  @Get('health')
  async health() {
    await this.careerService.db.q('select 1');
    return { status: 'ok', mode: config.mode };
  }
}
