import { IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Login accepts either an email address or a display name in the `identifier`
 * field. The service detects which by looking for an '@' character.
 */
export class LoginDto {
  /** Email address or display name. */
  @IsString()
  @MinLength(1)
  identifier!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
