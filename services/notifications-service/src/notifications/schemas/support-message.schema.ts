import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SupportMessageDocument = HydratedDocument<SupportMessage>;

@Schema({ timestamps: true, collection: 'support_messages' })
export class SupportMessage {
  @Prop({ required: true, index: true })
  threadId!: string;

  @Prop({ required: true })
  senderId!: string;

  @Prop({ required: true })
  senderName!: string;

  @Prop({ required: true })
  senderEmail!: string;

  @Prop({ required: true })
  senderRole!: string;

  @Prop({ required: true, trim: true })
  message!: string;
}

export const SupportMessageSchema = SchemaFactory.createForClass(SupportMessage);
