import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AppConfig } from '../config/configuration.js';
import { UsersService } from '../users/users.service.js';

export interface JwtPayload {
  sub: string;   // user id
  email: string;
  iat?: number;  // issued-at (Unix seconds) — set automatically by JwtService.sign()
}

/** The user shape attached to the request after a valid token. */
export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('jwtSecret', { infer: true }),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException();

    // Reject tokens issued before the revocation timestamp.
    // This covers: password changes, "log out all devices", forced revocations.
    const iat = payload.iat ?? 0;
    if (iat < user.tokenIssuedAfter) {
      throw new UnauthorizedException('Session expired — please sign in again');
    }

    return { id: user.id, email: user.email, displayName: user.displayName };
  }
}
