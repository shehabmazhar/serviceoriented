import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { TransformLoggingInterceptor } from '../common/interceptors/transform-logging.interceptor';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { CreateOrderDto, ValidatePromoDto } from './dto/create-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

interface RequestWithUser {
  user: {
    sub: string;
    email: string;
    role: string;
  };
}

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
@UseInterceptors(TransformLoggingInterceptor)
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('validate-promo')
  @ApiOperation({ summary: 'Validate a promotional discount code against a subtotal' })
  validatePromo(@Body() dto: ValidatePromoDto) {
    return this.ordersService.validatePromoCode(dto.code, dto.subtotal);
  }

  @Post()
  @ApiOperation({ summary: 'Create order, reserve inventory via teammate service, and push WS notification' })
  create(@Req() req: RequestWithUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(req.user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List orders for current customer or all orders for elevated staff roles' })
  findAll(@Req() req: RequestWithUser, @Query() query: OrderQueryDto) {
    return this.ordersService.findOrders(req.user, query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Aggregate total revenue, order count, and breakdown by status' })
  @UseGuards(RolesGuard)
  @Roles('admin', 'staff', 'delivery', 'customer_service')
  getStats() {
    return this.ordersService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order details and timeline by MongoDB ObjectId' })
  findOne(@Req() req: RequestWithUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.ordersService.findOrderById(req.user, id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update order status (Admin / Staff / Delivery / Customer Service)' })
  @UseGuards(RolesGuard)
  @Roles('admin', 'staff', 'delivery', 'customer_service')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, dto);
  }

  @Post(':id/advance-demo')
  @ApiOperation({ summary: 'Advance order to next fulfillment stage for live WebSocket tracking demo' })
  advanceDemo(@Req() req: RequestWithUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.ordersService.advanceDemoStatus(req.user, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel order and compensate by releasing reserved stock in Inventory Service' })
  cancel(@Req() req: RequestWithUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.ordersService.cancelOrder(req.user, id);
  }
}
