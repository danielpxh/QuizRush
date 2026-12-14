import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'displayName may only contain letters, numbers, and underscores',
  })
  displayName?: string;

  /** Current password — required when changing email or password. */
  @IsOptional()
  @IsString()
  currentPassword?: string;

  /** New password — requires currentPassword. */
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  newPassword?: string;

  /** Cloudinary CDN URL for the user's profile picture. */
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  avatarUrl?: string;
}
