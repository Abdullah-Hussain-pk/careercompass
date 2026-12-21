/**
 * FILE: apps/api/src/app.module.ts
 * PURPOSE: Wires the backend together: lists all controllers and services and turns on the global login/role guard.
 * USED BY: main.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - When you create a new controller -> import it and add it to `controllers`.
 *  - When you create a new service -> add it to `providers`.
 */
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Database } from './database/database.js';
import { AuthService } from './auth/auth.service.js';
import { AccessGuard } from './auth/access.guard.js';
import { CareerService } from './services/career.service.js';
import { ChatbotService } from './services/chatbot.service.js';
import { HealthController, RootHealthController } from './controllers/health.controller.js';
import { AuthController } from './controllers/auth.controller.js';
import { ProfileController } from './controllers/profile.controller.js';
import { CareersController } from './controllers/careers.controller.js';
import { AssessmentController } from './controllers/assessment.controller.js';
import { ConsultationController } from './controllers/consultation.controller.js';
import { AdminController } from './controllers/admin.controller.js';
import { ChatbotController } from './controllers/chatbot.controller.js';

@Module({
  // CHANGE HERE: register new controllers/services in these two lists.
  controllers: [
    RootHealthController,
    HealthController,
    AuthController,
    ProfileController,
    CareersController,
    AssessmentController,
    ConsultationController,
    AdminController,
    ChatbotController,
  ],
  providers: [
    Database,
    AuthService,
    CareerService,
    ChatbotService,
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
