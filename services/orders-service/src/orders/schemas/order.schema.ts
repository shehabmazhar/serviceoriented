import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PACKING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

@Schema({ _id: false })
export class OrderLineItem {
  @Prop({ required: true })
  sku!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, min: 0 })
  unitPrice!: number;

  @Prop({ required: true, min: 1 })
  quantity!: number;
}

@Schema({ timestamps: true, collection: 'orders' })
export class Order {
  @Prop({ required: true, unique: true })
  orderNumber!: string;

  @Prop({ required: true, index: true })
  userId!: string;

  @Prop({ required: true })
  customerEmail!: string;

  @Prop({ type: [OrderLineItem], required: true })
  items!: OrderLineItem[];

  @Prop({ min: 0 })
  subtotalAmount?: number;

  @Prop({ default: 0, min: 0 })
  discountAmount?: number;

  @Prop({ trim: true })
  promoCode?: string;

  @Prop({ required: true, min: 0 })
  totalAmount!: number;

  @Prop({ required: true })
  shippingAddress!: string;

  @Prop({ type: String, enum: ORDER_STATUSES, default: 'PENDING' })
  status!: OrderStatus;

  @Prop({
    type: [
      {
        status: { type: String, required: true },
        note: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  timeline!: Array<{ status: string; note: string; timestamp: Date }>;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
