/**
 * FILE: apps/api/src/controllers/chatbot.controller.ts
 * PURPOSE: Student-only HTTP endpoint (POST /api/chatbot) that forwards Career Assistant messages to ChatbotService.
 * USED BY: apps/api/src/app.module.ts and apps/web/src/pages/student/AssistantPage.tsx.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change who may use the assistant -> edit the @Roles('student') tag below.
 *  - To change message length validation, timeout, or rate limit -> edit apps/api/src/services/chatbot.service.ts.
 *  - The raw TCP socket port is NEVER exposed to the browser; Helmet CSP stays connectSrc 'self'.
 */
import { Controller, Post, Body, Req, Inject } from '@nestjs/common';
import { Roles, type AuthRequest } from '../auth/roles.decorator.js';
import { ChatbotService } from '../services/chatbot.service.js';

@Controller('api')
export class ChatbotController {
  constructor(@Inject(ChatbotService) private readonly chatbotService: ChatbotService) {}

  /** POST /api/chatbot - sends the logged-in student's question to the local TCP socket server. */
  // CHANGE HERE: roles allowed to use the Career Assistant.
  @Roles('student')
  @Post('chatbot')
  ask(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.chatbotService.ask(request.user, body);
  }
}
