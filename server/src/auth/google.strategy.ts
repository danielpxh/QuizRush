import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type VerifyCallback, type Profile } from 'passport-google-oauth20';
import type { AppConfig } from '../config/configuration.js';

/** Raw profile resolved by the Google strategy. */
export interface GoogleProfile {
  googleId: string;
  email: string;
  displayName: string;
  /** First name from Google profile, used to generate a display name fallback. */
  firstName: string;
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  private static readonly logger = new Logger(GoogleStrategy.name);

  constructor(config: ConfigService<AppConfig, true>) {
    const googleCfg = config.get('google', { infer: true });

    if (!googleCfg.clientId || !googleCfg.clientSecret) {
      GoogleStrategy.logger.warn(
        'GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not set — Google OAuth is disabled.',
      );
      // Provide dummy values so passport-oauth2 does not throw during instantiation.
      // The /auth/google endpoints will simply be non-functional until real creds are set.
      super({ clientID: 'disabled', clientSecret: 'disabled', callbackURL: '/' });
      return;
    }

    super({
      clientID: googleCfg.clientId,
      clientSecret: googleCfg.clientSecret,
      callbackURL: googleCfg.callbackUrl,
      scope: ['email', 'profile'],
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): void {
    const email = profile.emails?.[0]?.value ?? '';
    const googleProfile: GoogleProfile = {
      googleId: profile.id,
      email,
      displayName: profile.displayName ?? '',
      firstName: profile.name?.givenName ?? profile.displayName ?? 'User',
    };
    done(null, googleProfile);
  }
}
