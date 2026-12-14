import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class PackQuestionDto {
  @IsString()
  id!: string;

  @IsIn(['multiple', 'boolean'])
  type!: 'multiple' | 'boolean';

  @IsIn(['easy', 'medium', 'hard'])
  difficulty!: 'easy' | 'medium' | 'hard';

  @IsString()
  @MinLength(5)
  @MaxLength(500)
  question!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  correctAnswer!: string;

  @IsArray()
  @IsString({ each: true })
  incorrectAnswers!: string[];
}

export class CreateCommunityPackDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tags?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => PackQuestionDto)
  questions!: PackQuestionDto[];
}
