import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { InventoryClientService } from '../integration/inventory-client.service';
import { NotificationsClientService } from '../integration/notifications-client.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { Order, OrderDocument, OrderStatus } from './schemas/order.schema';

interface AuthUser {
  sub: string;
  email: string;
  role: string;
}

const PROGRESS_SEQUENCE: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PACKING',
  'SHIPPED',
  'DELIVERED',
];

const PROMO_RULES: Record<string, { discountPercent: number; minSubtotal: number; label: string }> = {
  SHEHAB10: { discountPercent: 10, minSubtotal: 0, label: '10% Storewide Launch Discount' },
  GAMER20: { discountPercent: 20, minSubtotal: 100, label: '20% Gaming Console & Titles Deal ($100+)' },
  VIP15: { discountPercent: 15, minSubtotal: 50, label: '15% VIP Member Reward ($50+)' },
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    private readonly inventoryClient: InventoryClientService,
    private readonly notificationsClient: NotificationsClientService,
  ) {}

  validatePromoCode(rawCode: string, subtotal: number) {
    const code = rawCode.trim().toUpperCase();
    const rule = PROMO_RULES[code];
    if (!rule) {
      throw new BadRequestException(`Invalid promo code: ${code}`);
    }
    if (subtotal < rule.minSubtotal) {
      throw new BadRequestException(
        `Promo code ${code} requires a minimum subtotal of $${rule.minSubtotal}`,
      );
    }

    const discountAmount = Math.round(subtotal * (rule.discountPercent / 100) * 100) / 100;
    const finalTotal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

    return {
      valid: true,
      code,
      label: rule.label,
      discountPercent: rule.discountPercent,
      discountAmount,
      finalTotal,
    };
  }

  async createOrder(user: AuthUser, dto: CreateOrderDto) {
    if (this.isElevatedRole(user.role)) {
      throw new ForbiddenException(
        'Staff accounts (Admin, Delivery, Customer Service) manage store operations and cannot place customer orders.',
      );
    }

    const cleanPromo = dto.promoCode?.trim().toUpperCase();
    if (cleanPromo && !PROMO_RULES[cleanPromo]) {
      throw new BadRequestException(`Invalid promo code: ${cleanPromo}`);
    }

    // Step 1: Integrate with Teammate Inventory Service to validate & reserve stock
    const reservedItems = await this.inventoryClient.reserveStock(dto.items);

    const subtotalAmount = reservedItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );

    let discountAmount = 0;
    let totalAmount = subtotalAmount;
    let appliedPromo: string | undefined;

    if (cleanPromo) {
      try {
        const promo = this.validatePromoCode(cleanPromo, subtotalAmount);
        discountAmount = promo.discountAmount;
        totalAmount = promo.finalTotal;
        appliedPromo = promo.code;
      } catch (err) {
        await this.inventoryClient.releaseStock(dto.items);
        throw err;
      }
    }

    const orderNumber = `NC-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    let savedOrder: OrderDocument;
    try {
      savedOrder = await this.orderModel.create({
        orderNumber,
        userId: user.sub,
        customerEmail: user.email,
        items: reservedItems,
        subtotalAmount,
        discountAmount,
        promoCode: appliedPromo,
        totalAmount,
        shippingAddress: dto.shippingAddress,
        status: 'PENDING',
        timeline: [
          {
            status: 'PENDING',
            note: appliedPromo
              ? `Order placed with promo ${appliedPromo} (-$${discountAmount.toFixed(2)}) and stock reserved`
              : 'Order placed and stock reserved for dispatch',
            timestamp: new Date(),
          },
        ],
      });
    } catch (err) {
      await this.inventoryClient.releaseStock(dto.items);
      throw err;
    }

    // Step 2: Emit real-time WebSocket notification via Notifications Service
    await this.notificationsClient.emitOrderEvent({
      userId: user.sub,
      orderId: savedOrder._id.toString(),
      orderNumber: savedOrder.orderNumber,
      eventType: 'ORDER_CREATED',
      status: savedOrder.status,
      title: `Order ${savedOrder.orderNumber} Placed`,
      message: `Your order totaling $${savedOrder.totalAmount.toFixed(2)} has been received.`,
    });

    return savedOrder.toObject();
  }

  private isElevatedRole(role: string): boolean {
    return ['admin', 'staff', 'delivery', 'customer_service'].includes(role);
  }

  async findOrders(user: AuthUser, query: OrderQueryDto) {
    const filter: Record<string, unknown> = {};
    if (!this.isElevatedRole(user.role)) {
      filter.userId = user.sub;
    }
    if (query.status) {
      filter.status = query.status;
    }
    return this.orderModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  async findOrderById(user: AuthUser, orderId: string) {
    const order = await this.orderModel.findById(orderId).lean();
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }
    if (!this.isElevatedRole(user.role) && order.userId !== user.sub) {
      throw new ForbiddenException('You do not have access to this order');
    }
    return order;
  }

  async updateStatus(orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    if (order.status === 'CANCELLED') {
      throw new BadRequestException('Cannot update status of a cancelled order');
    }

    order.status = dto.status;
    order.timeline.push({
      status: dto.status,
      note: dto.note || `Order moved to ${dto.status}`,
      timestamp: new Date(),
    });

    if (dto.status === 'CANCELLED') {
      await this.inventoryClient.releaseStock(
        order.items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
      );
    }

    await order.save();

    await this.notificationsClient.emitOrderEvent({
      userId: order.userId,
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      eventType: dto.status === 'CANCELLED' ? 'ORDER_CANCELLED' : 'ORDER_STATUS_UPDATED',
      status: order.status,
      title: `Order ${order.orderNumber}: ${order.status}`,
      message: dto.note || `Live update: Order status changed to ${order.status}`,
    });

    return order.toObject();
  }

  async advanceDemoStatus(user: AuthUser, orderId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }
    if (!this.isElevatedRole(user.role) && order.userId !== user.sub) {
      throw new ForbiddenException('You do not have access to this order');
    }
    if (order.status === 'CANCELLED' || order.status === 'DELIVERED') {
      throw new BadRequestException(`Order is already ${order.status}`);
    }

    const idx = PROGRESS_SEQUENCE.indexOf(order.status);
    const nextStatus = PROGRESS_SEQUENCE[Math.min(idx + 1, PROGRESS_SEQUENCE.length - 1)];

    return this.updateStatus(orderId, {
      status: nextStatus,
      note: `Fulfillment step advanced to ${nextStatus}`,
    });
  }

  async cancelOrder(user: AuthUser, orderId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }
    if (!this.isElevatedRole(user.role) && order.userId !== user.sub) {
      throw new ForbiddenException('You do not have access to cancel this order');
    }
    if (order.status === 'SHIPPED' || order.status === 'DELIVERED') {
      throw new BadRequestException(`Cannot cancel an order that is already ${order.status}`);
    }
    if (order.status === 'CANCELLED') {
      return order.toObject();
    }

    return this.updateStatus(orderId, {
      status: 'CANCELLED',
      note: 'Order cancelled and reserved items returned to inventory',
    });
  }

  async getStats() {
    const [totalOrders, revenueAgg, byStatus] = await Promise.all([
      this.orderModel.countDocuments(),
      this.orderModel.aggregate([
        { $match: { status: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      this.orderModel.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    return {
      totalOrders,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      byStatus,
    };
  }
}
