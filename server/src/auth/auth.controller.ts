import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config/configuration.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { AuthUser } from './jwt.strategy.js';
import type { GoogleProfile } from './google.strategy.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.auth.updateProfile(user.id, dto);
  }

  // ── Password reset ────────────────────────────────────────────────

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.auth.forgotPassword(dto.email);
    // Always return the same message regardless of whether the email exists.
    return { message: 'If that email is registered, a reset link has been sent.' };
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto.token, dto.password);
    return { message: 'Password reset successfully.' };
  }

  /** Revoke every active session — logs the user out of all devices. */
  @Post('revoke-sessions')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async revokeSessions(@CurrentUser() user: AuthUser) {
    await this.auth.revokeAllSessions(user.id);
    return { message: 'All sessions revoked.' };
  }

  // ── Google OAuth ──────────────────────────────────────────────────

  /** Step 1: redirect to Google's consent screen. */
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {
    // Passport redirects — no body needed.
  }

  /**
   * Step 2: Google redirects back here.
   * We sign the user in and redirect to the frontend with the JWT as a
   * query param so the SPA can pick it up and store it.
   */
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(
    @Req() req: Request & { user: GoogleProfile },
    @Res() res: Response,
  ) {
    const result = await this.auth.googleSignIn(req.user);
    const appUrl = this.config.get('appUrl', { infer: true });
    const params = new URLSearchParams({
      token: result.accessToken,
      id: result.user.id,
      email: result.user.email,
      displayName: result.user.displayName,
    });
    res.redirect(`${appUrl}/auth/callback?${params.toString()}`);
  }
}
