import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSupportMessageDto {
  @ApiProperty({ example: 'When will my PS5 order arrive in Cairo?' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(800)
  message!: string;

  @ApiPropertyOptional({
    description: 'Customer thread userId (required when a support agent replies to a customer)',
    example: '675079802f4e9c0012ab3001',
  })
  @IsOptional()
  @IsString()
  threadId?: string;
}
