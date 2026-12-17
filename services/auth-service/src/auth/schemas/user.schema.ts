import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export const USER_ROLES = [
  'customer',
  'staff',
  'admin',
  'delivery',
  'customer_service',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ALL_PERMISSIONS = [
  'shop',
  'track_orders',
  'view_orders',
  'manage_orders',
  'update_delivery',
  'support_tickets',
  'manage_products',
  'manage_users',
  'view_analytics',
] as const;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true })
  fullName!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({
    type: String,
    enum: USER_ROLES,
    default: 'customer',
  })
  role!: UserRole;

  @Prop({ type: [String], default: [] })
  permissions!: string[];

  @Prop({ type: String, required: false })
  resetCodeHash?: string;

  @Prop({ type: Date, required: false })
  resetCodeExpiresAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
