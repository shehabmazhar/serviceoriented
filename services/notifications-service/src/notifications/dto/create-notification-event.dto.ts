import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class CreateNotificationEventDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  orderId!: string;

  @ApiProperty({ example: 'NC-823412-419' })
  @IsString()
  @IsNotEmpty()
  orderNumber!: string;

  @ApiProperty({ enum: ['ORDER_CREATED', 'ORDER_STATUS_UPDATED', 'ORDER_CANCELLED'] })
  @IsIn(['ORDER_CREATED', 'ORDER_STATUS_UPDATED', 'ORDER_CANCELLED'])
  eventType!: 'ORDER_CREATED' | 'ORDER_STATUS_UPDATED' | 'ORDER_CANCELLED';

  @ApiProperty({ example: 'SHIPPED' })
  @IsString()
  @IsNotEmpty()
  status!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  message!: string;
}
