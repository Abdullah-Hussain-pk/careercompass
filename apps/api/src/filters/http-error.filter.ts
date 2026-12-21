/**
 * FILE: apps/api/src/filters/http-error.filter.ts
 * PURPOSE: Catches every error in the API and turns it into a clean JSON message with the right status code (400, 409, 500...).
 * USED BY: main.ts (registered with app.useGlobalFilters).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change an error message shown to users -> edit the text in the `message` section at the bottom of `catch`.
 *  - To map another database error code to a status -> add it to the `statusCode` chain (23505 = duplicate, 23503 = missing reference).
 */
import { Catch, HttpException, type ExceptionFilter, type ArgumentsHost } from '@nestjs/common';
import type { Response } from 'express';
import { ZodError } from 'zod';

/** Turns any thrown error into `{ message }` JSON. */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(error: any, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    // Validation errors (bad input) -> 400 with a readable list.
    if (error instanceof ZodError) {
      response.status(400).json({
        message: error.issues
          .map((issue) => `${issue.path.join('.') || 'Input'}: ${issue.message}`)
          .join(' '),
      });
      return;
    }
    const statusCode =
      error instanceof HttpException
        ? error.getStatus()
        : error.code === '23505'
          ? 409
          : error.code === '23503'
            ? 400
            : 500;
    if (statusCode === 500) console.error('Request failed:', error.code ?? error.name);
    // CHANGE HERE: the user-facing error texts.
    response.status(statusCode).json({
      message:
        error instanceof HttpException
          ? error.message
          : statusCode === 409
            ? 'This record already exists or this slot was just booked.'
            : statusCode === 400
              ? 'A referenced record is unavailable.'
              : 'The server could not complete this request.',
    });
  }
}
