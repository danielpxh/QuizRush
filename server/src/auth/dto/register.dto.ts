import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'displayName may only contain letters, numbers, and underscores',
  })
  displayName!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72) // bcrypt max input length
  password!: string;
}
