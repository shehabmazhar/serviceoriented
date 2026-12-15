import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class OrderItemDto {
  @ApiProperty({ example: 'SH-PS5-07' })
  @IsString()
  @IsNotEmpty()
  sku!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateOrderDto {
  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @ApiProperty({ example: 'Building 4, Smart Village Tech Campus, Giza' })
  @IsString()
  @MinLength(5)
  shippingAddress!: string;

  @ApiPropertyOptional({ example: 'SHEHAB10' })
  @IsOptional()
  @IsString()
  promoCode?: string;
}

export class ValidatePromoDto {
  @ApiProperty({ example: 'SHEHAB10' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 499 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal!: number;
}
