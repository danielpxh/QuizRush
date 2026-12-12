import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSharedResultDto {
  @IsInt() @Min(0) @Max(1_000_000)
  score!: number;

  @IsInt() @Min(0)
  correctCount!: number;

  @IsInt() @Min(1) @Max(50)
  total!: number;

  @IsOptional() @IsInt() @Min(0)
  bestStreak?: number;

  @IsOptional() @IsInt() @Min(0)
  totalTimeMs?: number;

  @IsOptional() @IsString() @MaxLength(100)
  categoryName?: string;

  @IsOptional() @IsString() @IsIn(['any', 'easy', 'medium', 'hard'])
  difficulty?: string;

  @IsOptional() @IsString() @IsIn(['standard', 'daily', 'practice', 'custom'])
  mode?: string;

  /** Caller passes this only when signed in. */
  @IsOptional() @IsString() @MaxLength(30)
  displayName?: string;
}
