/**
 * FILE: apps/api/src/controllers/consultation.controller.ts
 * PURPOSE: Counselling routes: list counsellors, manage time slots, book/cancel sessions, read student context and session notes.
 * USED BY: app.module.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change who may call a route -> edit its @Roles(...) tag.
 *  - To change booking rules -> services/career.service.ts (`addSlot`, `book`, `updateBooking`).
 */
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  Inject,
} from '@nestjs/common';
import { Roles, type AuthRequest } from '../auth/roles.decorator.js';
import { CareerService } from '../services/career.service.js';

@Controller('api')
export class ConsultationController {
  constructor(@Inject(CareerService) private careerService: CareerService) {}

  /** GET /api/counsellors */
  @Get('counsellors')
  listCounsellors() {
    return this.careerService.counsellors();
  }

  /** GET /api/slots - free future slots (students). */
  @Roles('student')
  @Get('slots')
  availableSlots() {
    return this.careerService.available();
  }

  /** POST /api/slots - counsellor adds a slot. */
  @Roles('counsellor')
  @Post('slots')
  addSlot(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.careerService.addSlot(request.user, body);
  }

  /** DELETE /api/slots/:id - counsellor removes a slot. */
  @Roles('counsellor')
  @Delete('slots/:id')
  removeSlot(@Req() request: AuthRequest, @Param('id') slotId: string) {
    return this.careerService.removeSlot(request.user, slotId);
  }

  /** POST /api/bookings - student books a slot. */
  @Roles('student')
  @Post('bookings')
  book(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.careerService.book(request.user, body);
  }

  /** PATCH /api/bookings/:id - cancel or change consent. */
  @Roles('student', 'counsellor')
  @Patch('bookings/:id')
  updateBooking(
    @Req() request: AuthRequest,
    @Param('id') bookingId: string,
    @Body() body: unknown,
  ) {
    return this.careerService.updateBooking(request.user, bookingId, body);
  }

  /** GET /api/bookings/:id/context - the student's shared results (counsellor). */
  @Roles('counsellor')
  @Get('bookings/:id/context')
  studentContext(@Req() request: AuthRequest, @Param('id') bookingId: string) {
    return this.careerService.context(request.user, bookingId);
  }

  /** GET /api/bookings/:id/note - read the private session note. */
  @Roles('counsellor')
  @Get('bookings/:id/note')
  readNote(@Req() request: AuthRequest, @Param('id') bookingId: string) {
    return this.careerService.note(request.user, bookingId);
  }

  /** PUT /api/bookings/:id/note - save the private session note. */
  @Roles('counsellor')
  @Put('bookings/:id/note')
  saveNote(@Req() request: AuthRequest, @Param('id') bookingId: string, @Body() body: unknown) {
    return this.careerService.note(request.user, bookingId, body);
  }
}
